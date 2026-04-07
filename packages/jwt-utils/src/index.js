"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createJWTUtils = exports.JWTUtils = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
class JWTUtils {
    constructor(config) {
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
    generateToken(payload, options) {
        const signOptions = {
            expiresIn: this.defaultExpiresIn,
            ...(this.defaultIssuer && { issuer: this.defaultIssuer }),
            ...(this.defaultAudience && { audience: this.defaultAudience }),
            ...options,
        };
        return jsonwebtoken_1.default.sign(payload, this.secret, signOptions);
    }
    /**
     * Verify and decode a JWT token
     * @param token - JWT token to verify
     * @param options - Optional JWT verify options
     * @returns Decoded token payload
     * @throws Error if token is invalid or expired
     */
    verifyToken(token, options) {
        try {
            const verifyOptions = {
                ...(this.defaultIssuer && { issuer: this.defaultIssuer }),
                ...(this.defaultAudience && { audience: this.defaultAudience }),
                ...options,
            };
            const decoded = jsonwebtoken_1.default.verify(token, this.secret, verifyOptions);
            return decoded;
        }
        catch (error) {
            if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
                throw new Error('Token has expired');
            }
            else if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
                throw new Error('Invalid token');
            }
            else {
                throw new Error('Token verification failed');
            }
        }
    }
    /**
     * Decode a JWT token without verification (use cautiously)
     * @param token - JWT token to decode
     * @returns Decoded token payload or null if invalid
     */
    decodeToken(token) {
        try {
            return jsonwebtoken_1.default.decode(token);
        }
        catch {
            return null;
        }
    }
    /**
     * Generate a refresh token with longer expiry
     * @param payload - Data to encode in the token
     * @param expiresIn - Custom expiry time (default: 7 days)
     * @returns Signed refresh token
     */
    generateRefreshToken(payload, expiresIn = '7d') {
        return this.generateToken(payload, { expiresIn: expiresIn });
    }
    /**
     * Extract token from Authorization header
     * @param authHeader - Authorization header value (e.g., "Bearer <token>")
     * @returns Extracted token or null
     */
    extractTokenFromHeader(authHeader) {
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
    isTokenExpired(token) {
        try {
            const decoded = this.decodeToken(token);
            if (!decoded || !decoded.exp) {
                return true;
            }
            const currentTime = Math.floor(Date.now() / 1000);
            return decoded.exp < currentTime;
        }
        catch {
            return true;
        }
    }
    /**
     * Get remaining time until token expiry
     * @param token - JWT token to check
     * @returns Remaining time in seconds, or 0 if expired/invalid
     */
    getTokenExpiryTime(token) {
        try {
            const decoded = this.decodeToken(token);
            if (!decoded || !decoded.exp) {
                return 0;
            }
            const currentTime = Math.floor(Date.now() / 1000);
            const remaining = decoded.exp - currentTime;
            return remaining > 0 ? remaining : 0;
        }
        catch {
            return 0;
        }
    }
}
exports.JWTUtils = JWTUtils;
/**
 * Create a JWT utility instance
 * @param config - JWT configuration
 * @returns JWTUtils instance
 */
const createJWTUtils = (config) => {
    return new JWTUtils(config);
};
exports.createJWTUtils = createJWTUtils;
exports.default = JWTUtils;
//# sourceMappingURL=index.js.map