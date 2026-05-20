import crypto from 'crypto';
import { Service } from 'typedi';
import { createJWTUtils } from '@pehchan/jwt-utils';
import {
  ACCESS_TOKEN_EXPIRY,
  ACCESS_TOKEN_EXPIRY_SECONDS,
  JWT_AUDIENCE,
  JWT_ISSUER,
  LOGIN_TOKEN_EXPIRY_SECONDS,
  REFRESH_TOKEN_EXPIRY,
  REFRESH_TOKEN_TTL_SECONDS,
} from '../constants/AppConstants';
import { AccessTokenPayload, MPINSetupTokenPayload, RefreshTokenPayload } from '../interfaces/SessionModel';
import { JWTPayloadType } from '../enum/AuthEnum';

@Service()
export class TokenService {
  private readonly jwt = createJWTUtils({
    secret: process.env.JWT_SECRET ?? 'change-me',
    expiresIn: ACCESS_TOKEN_EXPIRY,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });

  createAccessToken(userId: string, sessionId: string): { token: string; expiresIn: number } {
    const token = this.jwt.generateToken({
      sub: userId,
      sid: sessionId,
      type: JWTPayloadType.ACCESS,
    });

    return {
      token,
      expiresIn: ACCESS_TOKEN_EXPIRY_SECONDS,
    };
  }

  createRefreshToken(userId: string, sessionId: string, refreshId: string): { token: string; expiresIn: number } {
    const token = this.jwt.generateRefreshToken(
      {
        sub: userId,
        sid: sessionId,
        rid: refreshId,
        type: JWTPayloadType.REFRESH,
      },
      REFRESH_TOKEN_EXPIRY
    );

    return {
      token,
      expiresIn: REFRESH_TOKEN_TTL_SECONDS,
    };
  }

  createLoginToken(userId: string): { token: string } {
    const token = this.jwt.generateRefreshToken(
      {
        userId,
        IssuedAt: Date.now(),
        ExpiresAt: Date.now() + LOGIN_TOKEN_EXPIRY_SECONDS * 1000,
      },
      `${LOGIN_TOKEN_EXPIRY_SECONDS}s`
    );

    return {
      token,
    };
  }

  createMPINSetupToken(userId: string, deviceFingerprintHash: string): { token: string; expiresIn: number } {
    const token = this.jwt.generateToken({
      sub: userId,
      dfp: deviceFingerprintHash,
      type: JWTPayloadType.MPIN_SETUP,
    });

    return {
      token,
      expiresIn: ACCESS_TOKEN_EXPIRY_SECONDS,
    };
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    const payload = this.jwt.verifyToken(token) as AccessTokenPayload;
    if (payload.type !== JWTPayloadType.ACCESS) {
      throw new Error('Invalid access token');
    }
    return payload;
  }

  verifyRefreshToken(token: string): RefreshTokenPayload {
    const payload = this.jwt.verifyToken(token) as RefreshTokenPayload;
    if (payload.type !== JWTPayloadType.REFRESH) {
      throw new Error('Invalid refresh token');
    }
    return payload;
  }

  verifyMPINSetupToken(token: string): MPINSetupTokenPayload {
    const payload = this.jwt.verifyToken(token) as MPINSetupTokenPayload;
    if (payload.type !== JWTPayloadType.MPIN_SETUP) {
      throw new Error('Invalid MPIN setup token');
    }
    return payload;
  }

  extractBearerToken(authHeader: string | undefined): string | null {
    return this.jwt.extractTokenFromHeader(authHeader);
  }

  generateOpaqueToken(size = 48): string {
    return crypto.randomBytes(size).toString('base64url');
  }

  generateTokenId(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  matchesToken(token: string, hashedToken: string): boolean {
    const computedHash = this.hashToken(token);
    return crypto.timingSafeEqual(Buffer.from(computedHash), Buffer.from(hashedToken));
  }
}
