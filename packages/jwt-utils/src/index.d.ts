import { SignOptions, VerifyOptions, JwtPayload } from 'jsonwebtoken';
export interface JWTConfig {
  secret: string;
  expiresIn?: string;
  issuer?: string;
  audience?: string;
}
export interface TokenPayload extends JwtPayload {
  [key: string]: any;
}
export declare class JWTUtils {
  private secret;
  private defaultExpiresIn;
  private defaultIssuer?;
  private defaultAudience?;
  constructor(config: JWTConfig);
  /**
   * Generate a JWT token
   * @param payload - Data to encode in the token
   * @param options - Optional JWT sign options to override defaults
   * @returns Signed JWT token
   */
  generateToken(payload: TokenPayload, options?: SignOptions): string;
  /**
   * Verify and decode a JWT token
   * @param token - JWT token to verify
   * @param options - Optional JWT verify options
   * @returns Decoded token payload
   * @throws Error if token is invalid or expired
   */
  verifyToken(token: string, options?: VerifyOptions): TokenPayload;
  /**
   * Decode a JWT token without verification (use cautiously)
   * @param token - JWT token to decode
   * @returns Decoded token payload or null if invalid
   */
  decodeToken(token: string): TokenPayload | null;
  /**
   * Generate a refresh token with longer expiry
   * @param payload - Data to encode in the token
   * @param expiresIn - Custom expiry time (default: 7 days)
   * @returns Signed refresh token
   */
  generateRefreshToken(payload: TokenPayload, expiresIn?: string): string;
  /**
   * Extract token from Authorization header
   * @param authHeader - Authorization header value (e.g., "Bearer <token>")
   * @returns Extracted token or null
   */
  extractTokenFromHeader(authHeader: string | undefined): string | null;
  /**
   * Check if a token is expired without throwing an error
   * @param token - JWT token to check
   * @returns true if expired, false otherwise
   */
  isTokenExpired(token: string): boolean;
  /**
   * Get remaining time until token expiry
   * @param token - JWT token to check
   * @returns Remaining time in seconds, or 0 if expired/invalid
   */
  getTokenExpiryTime(token: string): number;
}
/**
 * Create a JWT utility instance
 * @param config - JWT configuration
 * @returns JWTUtils instance
 */
export declare const createJWTUtils: (config: JWTConfig) => JWTUtils;
export default JWTUtils;
//# sourceMappingURL=index.d.ts.map
