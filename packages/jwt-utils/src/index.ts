import jwt, { SignOptions, VerifyOptions, JwtPayload } from 'jsonwebtoken';

export interface JWTConfig {
  secret: string;
  expiresIn?: string;
  issuer?: string;
  audience?: string;
}

export interface TokenPayload extends JwtPayload {
  [key: string]: any;
}

export class JWTUtils {
  private secret: string;
  private defaultExpiresIn: string;
  private defaultIssuer?: string;
  private defaultAudience?: string;

  constructor(config: JWTConfig) {
    this.secret = config.secret;
    this.defaultExpiresIn = config.expiresIn || '24h';
    this.defaultIssuer = config.issuer;
    this.defaultAudience = config.audience;
  }

  /**
   * Generate a JWT token
   * @param payload - Data to encode in the token
   * @param options - Optional JWT sign options to override defaults
   * @returns Signed JWT token
   */
  generateToken(payload: TokenPayload, options?: SignOptions): string {
    const signOptions: SignOptions = {
      expiresIn: this.defaultExpiresIn as any,
      ...(this.defaultIssuer && { issuer: this.defaultIssuer }),
      ...(this.defaultAudience && { audience: this.defaultAudience }),
      ...options,
    };

    return jwt.sign(payload, this.secret, signOptions);
  }

  /**
   * Verify and decode a JWT token
   * @param token - JWT token to verify
   * @param options - Optional JWT verify options
   * @returns Decoded token payload
   * @throws Error if token is invalid or expired
   */
  verifyToken(token: string, options?: VerifyOptions): TokenPayload {
    try {
      const verifyOptions: VerifyOptions = {
        ...(this.defaultIssuer && { issuer: this.defaultIssuer }),
        ...(this.defaultAudience && { audience: this.defaultAudience }),
        ...options,
      };

      const decoded = jwt.verify(token, this.secret, verifyOptions) as TokenPayload;
      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('Token has expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Invalid token');
      } else {
        throw new Error('Token verification failed');
      }
    }
  }

  /**
   * Decode a JWT token without verification (use cautiously)
   * @param token - JWT token to decode
   * @returns Decoded token payload or null if invalid
   */
  decodeToken(token: string): TokenPayload | null {
    try {
      return jwt.decode(token) as TokenPayload;
    } catch {
      return null;
    }
  }

  /**
   * Generate a refresh token with longer expiry
   * @param payload - Data to encode in the token
   * @param expiresIn - Custom expiry time (default: 7 days)
   * @returns Signed refresh token
   */
  generateRefreshToken(payload: TokenPayload, expiresIn: string = '7d'): string {
    return this.generateToken(payload, { expiresIn: expiresIn as any });
  }

  /**
   * Extract token from Authorization header
   * @param authHeader - Authorization header value (e.g., "Bearer <token>")
   * @returns Extracted token or null
   */
  extractTokenFromHeader(authHeader: string | undefined): string | null {
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length === 2 && parts[0] === 'Bearer') {
      return parts[1];
    }

    return null;
  }

  /**
   * Check if a token is expired without throwing an error
   * @param token - JWT token to check
   * @returns true if expired, false otherwise
   */
  isTokenExpired(token: string): boolean {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded || !decoded.exp) {
        return true;
      }

      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp < currentTime;
    } catch {
      return true;
    }
  }

  /**
   * Get remaining time until token expiry
   * @param token - JWT token to check
   * @returns Remaining time in seconds, or 0 if expired/invalid
   */
  getTokenExpiryTime(token: string): number {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded || !decoded.exp) {
        return 0;
      }

      const currentTime = Math.floor(Date.now() / 1000);
      const remaining = decoded.exp - currentTime;
      return remaining > 0 ? remaining : 0;
    } catch {
      return 0;
    }
  }
}

/**
 * Create a JWT utility instance
 * @param config - JWT configuration
 * @returns JWTUtils instance
 */
export const createJWTUtils = (config: JWTConfig): JWTUtils => {
  return new JWTUtils(config);
};

export default JWTUtils;
