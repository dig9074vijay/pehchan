import { Service, Inject } from 'typedi';
import { ulid } from 'ulid';
import { AuthSession, SessionStatus } from '../entity/AuthSession';
import { SESSION_CACHE_PREFIX, SESSION_TTL_SECONDS } from '../constants/AppConstants';
import { RedisService } from './RedisService';
import { TokenService } from './TokenService';
import { DeviceFingerprintService } from './DeviceFingerprintService';
import { AuthSessionRepository } from '../repository/AuthSessionRepository';
import { RefreshSessionResult, RequestContextMeta, SessionCacheData, SessionIssueResult } from '../interfaces/SessionModel';

interface CreateSessionInput {
  userId: string;
  context: RequestContextMeta;
}

@Service()
export class SessionService {
  @Inject()
  private redisService!: RedisService;

  @Inject()
  private tokenService!: TokenService;

  @Inject()
  private deviceFingerprintService!: DeviceFingerprintService;

  @Inject()
  private authSessionRepository!: AuthSessionRepository;

  async createSession(input: CreateSessionInput): Promise<SessionIssueResult> {
    const sessionId = ulid();
    const sessionToken = this.tokenService.generateOpaqueToken();
    const refreshId = this.tokenService.generateTokenId();
    const accessToken = this.tokenService.createAccessToken(input.userId, sessionId);
    const refreshToken = this.tokenService.createRefreshToken(input.userId, sessionId, refreshId);

    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
    const refreshExpiresAt = new Date(Date.now() + refreshToken.expiresIn * 1000);
    const now = new Date();

    const session = await this.authSessionRepository.create({
      id: sessionId,
      userId: input.userId,
      sessionTokenHash: this.tokenService.hashToken(sessionToken),
      refreshTokenHash: this.tokenService.hashToken(refreshToken.token),
      currentRefreshId: refreshId,
      status: SessionStatus.ACTIVE,
      deviceId: input.context.deviceID,
      deviceType: input.context.deviceType,
      deviceModel: input.context.deviceModel,
      osVersion: input.context.osVersion,
      appVersion: input.context.appVersion,
      deviceFingerprintHash: input.context.deviceFingerprintHash,
      ipAddress: input.context.ipAddress ?? null,
      userAgent: input.context.userAgent ?? null,
      expiresAt,
      refreshExpiresAt,
      lastActivityAt: now,
      lastRefreshedAt: now,
    });

    await this.cacheSession(session);

    return {
      authToken: accessToken.token,
      refreshToken: refreshToken.token,
      sessionToken,
      sessionId,
      tokenType: 'Bearer',
      expiresIn: accessToken.expiresIn,
      refreshExpiresIn: refreshToken.expiresIn,
    };
  }

  async verifyActiveSession(sessionId: string, sessionToken: string, context: RequestContextMeta): Promise<AuthSession> {
    const session = await this.getSession(sessionId);
    if (!session || session.status !== SessionStatus.ACTIVE) {
      throw new Error('Session is invalid or expired');
    }

    if (session.expiresAt.getTime() <= Date.now() || session.refreshExpiresAt.getTime() <= Date.now()) {
      await this.revokeSession(session.id, 'session_expired');
      throw new Error('Session has expired');
    }

    if (!this.tokenService.matchesToken(sessionToken, session.sessionTokenHash)) {
      throw new Error('Session token mismatch');
    }

    this.ensureMobileDeviceMatch(session, context);

    session.lastActivityAt = new Date();
    session.appVersion = context.appVersion!;
    session.ipAddress = context.ipAddress ?? session.ipAddress;
    session.userAgent = context.userAgent ?? session.userAgent;
    await this.authSessionRepository.save(session);
    await this.cacheSession(session);

    return session;
  }

  async refreshSession(refreshToken: string, sessionToken: string, context: RequestContextMeta): Promise<RefreshSessionResult> {
    const refreshPayload = this.tokenService.verifyRefreshToken(refreshToken);
    const session = await this.getSession(refreshPayload.sid);

    if (!session || session.status !== SessionStatus.ACTIVE) {
      throw new Error('Session is invalid or expired');
    }

    if (refreshPayload.sub !== session.userId) {
      await this.revokeSession(session.id, 'refresh_token_subject_mismatch');
      throw new Error('Refresh token is invalid');
    }

    if (!this.tokenService.matchesToken(sessionToken, session.sessionTokenHash)) {
      throw new Error('Session token mismatch');
    }

    this.ensureMobileDeviceMatch(session, context);

    if (session.refreshExpiresAt.getTime() <= Date.now()) {
      await this.revokeSession(session.id, 'refresh_token_expired');
      throw new Error('Refresh token has expired');
    }

    const refreshTokenMatches = this.tokenService.matchesToken(refreshToken, session.refreshTokenHash);
    const refreshIdMatches = session.currentRefreshId === refreshPayload.rid;

    if (!refreshTokenMatches || !refreshIdMatches) {
      await this.revokeSession(session.id, 'refresh_token_reuse_detected');
      throw new Error('Refresh token is invalid');
    }

    const nextRefreshId = this.tokenService.generateTokenId();
    const accessToken = this.tokenService.createAccessToken(session.userId, session.id);
    const nextRefreshToken = this.tokenService.createRefreshToken(session.userId, session.id, nextRefreshId);

    session.refreshTokenHash = this.tokenService.hashToken(nextRefreshToken.token);
    session.currentRefreshId = nextRefreshId;
    session.lastRefreshedAt = new Date();
    session.lastActivityAt = new Date();
    session.appVersion = context.appVersion!;
    session.ipAddress = context.ipAddress ?? session.ipAddress;
    session.userAgent = context.userAgent ?? session.userAgent;

    await this.authSessionRepository.save(session);
    await this.cacheSession(session);

    return {
      userId: session.userId,
      authToken: accessToken.token,
      refreshToken: nextRefreshToken.token,
      sessionToken,
      sessionId: session.id,
      tokenType: 'Bearer',
      expiresIn: accessToken.expiresIn,
      refreshExpiresIn: nextRefreshToken.expiresIn,
    };
  }

  async revokeSession(sessionId: string, reason = 'logout'): Promise<void> {
    const session = await this.authSessionRepository.findById(sessionId);
    if (!session) {
      return;
    }

    session.status = SessionStatus.REVOKED;
    session.revokedAt = new Date();
    session.revokeReason = reason;
    await this.authSessionRepository.save(session);
    await this.redisService.del(this.getSessionCacheKey(sessionId));
  }

  async revokeActiveSessionsForUser(userId: string, reason: string, exceptSessionId?: string): Promise<void> {
    const sessions = await this.authSessionRepository.findActiveByUserId(userId);

    await Promise.all(
      sessions
        .filter((session) => session.id !== exceptSessionId)
        .map(async (session) => {
          session.status = SessionStatus.REVOKED;
          session.revokedAt = new Date();
          session.revokeReason = reason;
          await this.authSessionRepository.save(session);
          await this.redisService.del(this.getSessionCacheKey(session.id));
        })
    );
  }

  private async getSession(sessionId: string): Promise<AuthSession | null> {
    const cached = await this.redisService.getJson<SessionCacheData>(this.getSessionCacheKey(sessionId));
    if (cached) {
      return this.mapCacheToEntity(cached);
    }

    const session = await this.authSessionRepository.findById(sessionId);
    if (!session) {
      return null;
    }

    await this.cacheSession(session);
    return session;
  }

  private async cacheSession(session: AuthSession): Promise<void> {
    const refreshTtlSeconds = Math.max(Math.floor((session.refreshExpiresAt.getTime() - Date.now()) / 1000), 1);
    const cacheData: SessionCacheData = {
      id: session.id,
      userId: session.userId,
      sessionTokenHash: session.sessionTokenHash,
      refreshTokenHash: session.refreshTokenHash,
      currentRefreshId: session.currentRefreshId,
      status: session.status,
      deviceId: session.deviceId,
      deviceType: session.deviceType as SessionCacheData['deviceType'],
      deviceModel: session.deviceModel,
      osVersion: session.osVersion,
      appVersion: session.appVersion,
      deviceFingerprintHash: session.deviceFingerprintHash,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      expiresAt: session.expiresAt.getTime(),
      refreshExpiresAt: session.refreshExpiresAt.getTime(),
      lastActivityAt: session.lastActivityAt?.getTime() ?? null,
      lastRefreshedAt: session.lastRefreshedAt?.getTime() ?? null,
    };

    await this.redisService.setJsonWithExpiry(this.getSessionCacheKey(session.id), cacheData, refreshTtlSeconds);
  }

  private getSessionCacheKey(sessionId: string): string {
    return `${SESSION_CACHE_PREFIX}:${sessionId}`;
  }

  private mapCacheToEntity(cache: SessionCacheData): AuthSession {
    const entity = new AuthSession();
    entity.id = cache.id;
    entity.userId = cache.userId;
    entity.sessionTokenHash = cache.sessionTokenHash;
    entity.refreshTokenHash = cache.refreshTokenHash;
    entity.currentRefreshId = cache.currentRefreshId;
    entity.status = cache.status;
    entity.deviceId = cache.deviceId;
    entity.deviceType = cache.deviceType;
    entity.deviceModel = cache.deviceModel;
    entity.osVersion = cache.osVersion;
    entity.appVersion = cache.appVersion;
    entity.deviceFingerprintHash = cache.deviceFingerprintHash;
    entity.ipAddress = cache.ipAddress ?? null;
    entity.userAgent = cache.userAgent ?? null;
    entity.expiresAt = new Date(cache.expiresAt);
    entity.refreshExpiresAt = new Date(cache.refreshExpiresAt);
    entity.lastActivityAt = cache.lastActivityAt ? new Date(cache.lastActivityAt) : null;
    entity.lastRefreshedAt = cache.lastRefreshedAt ? new Date(cache.lastRefreshedAt) : null;
    entity.revokedAt = null;
    entity.revokeReason = null;
    entity.createdAt = new Date();
    entity.updatedAt = new Date();
    return entity;
  }

  private ensureMobileDeviceMatch(session: AuthSession, context: RequestContextMeta): void {
    if (session.deviceId !== context.deviceID || session.deviceType !== context.deviceType) {
      throw new Error('Device metadata mismatch');
    }

    if (!this.deviceFingerprintService.matchesFingerprint(session.deviceFingerprintHash, context)) {
      throw new Error('Device fingerprint mismatch');
    }
  }
}
