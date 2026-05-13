import { JwtPayload } from 'jsonwebtoken';
import { SessionStatus } from '../entity/AuthSession';
import { MobileDeviceMetadata, MobileDeviceType } from './AuthModel';
import { JWTPayloadType } from '../enum/AuthEnum';

export interface RequestContextMeta extends MobileDeviceMetadata {
  ipAddress?: string;
  userAgent?: string;
  deviceFingerprintHash: string;
}

export interface AuthenticatedRequestContext {
  userId: string;
  sessionId: string;
  sessionToken: string;
  accessToken: string;
  deviceType: MobileDeviceType;
  deviceID: string;
}

export interface SessionCacheData {
  id: string;
  userId: string;
  sessionTokenHash: string;
  refreshTokenHash: string;
  currentRefreshId: string;
  status: SessionStatus;
  deviceId: string;
  deviceType: MobileDeviceType;
  deviceModel: string;
  osVersion: string;
  appVersion: string;
  deviceFingerprintHash: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  expiresAt: number;
  refreshExpiresAt: number;
  lastActivityAt?: number | null;
  lastRefreshedAt?: number | null;
}

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  sid: string;
  type: JWTPayloadType.ACCESS;
}

export interface MPINSetupTokenPayload extends JwtPayload {
  sub: string;
  dfp: string;
  type: JWTPayloadType.MPIN_SETUP;
}

export interface RefreshTokenPayload extends JwtPayload {
  sub: string;
  sid: string;
  rid: string;
  type: JWTPayloadType.REFRESH;
}

export interface SessionIssueResult {
  authToken: string;
  refreshToken: string;
  sessionToken: string;
  sessionId: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshExpiresIn: number;
}

export interface RefreshSessionResult extends SessionIssueResult {
  userId: string;
}
