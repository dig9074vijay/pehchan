import { ExpressMiddlewareInterface, UnauthorizedError } from 'routing-controllers';
import { Service } from 'typedi';
import { Request, Response, NextFunction } from 'express';
import JWTUtils from '../../../../packages/jwt-utils/dist/index';

/**
 * Extend Express Request to include JWT payload
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    applicationId?: string;
    mobile?: string;
    employeeId?: string;
  };
}

/**
 * Authentication Middleware
 * Extracts Bearer token from Authorization header and verifies JWT
 * Attaches decoded payload to request.user
 *
 * Usage: Apply selectively with @UseBefore(AuthMiddleware) on protected routes
 */
@Service()
export class AuthMiddleware implements ExpressMiddlewareInterface {
  use(request: AuthenticatedRequest, _response: Response, next: NextFunction): void {
    try {
      // Get authorization header
      const authHeader = request.headers.authorization;

      if (!authHeader) {
        throw new UnauthorizedError('Authorization header is missing');
      }

      // Extract token from "Bearer <token>" format
      const token = authHeader.replace('Bearer ', '').trim();

      if (!token) {
        throw new UnauthorizedError('Token is missing');
      }

      // Verify JWT token
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
      const payload = jwtUtils.verifyToken(token);

      // Attach decoded payload to request
      request.user = {
        applicationId: payload.applicationId,
        mobile: payload.mobile,
        employeeId: payload.employeeId,
      };

      next();
    } catch (error: any) {
      // Handle JWT verification errors
      if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Token has expired');
      } else if (error.name === 'JsonWebTokenError') {
        throw new UnauthorizedError('Invalid token');
      } else if (error instanceof UnauthorizedError) {
        throw error;
      } else {
        throw new UnauthorizedError('Authentication failed');
      }
    }
  }
}
