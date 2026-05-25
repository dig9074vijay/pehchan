import { Middleware, ExpressErrorMiddlewareInterface, HttpError } from 'routing-controllers';
import { Request, Response, NextFunction } from 'express';
import { RateLimitError } from '../classes/RateLimitError';
import { Service } from 'typedi';

@Service()
@Middleware({ type: 'after' })
export class RateLimitErrorHandler implements ExpressErrorMiddlewareInterface {
  error(error: any, _request: Request, response: Response, _next: NextFunction): void {
    if (error instanceof RateLimitError) {
      const resetTimeSeconds = Math.ceil((error.resetTime - Date.now()) / 1000);

      response.status(429).json({
        success: false,
        error: 'Too Many Requests',
        message: error.message,
        retryAfter: resetTimeSeconds,
        resetTime: error.resetTime,
        remaining: error.remaining,
      });
      return;
    }

    // Pass to next error handler if not a RateLimitError
    if (error instanceof HttpError) {
      response.status(error.httpCode).json({
        success: false,
        error: error.name,
        message: error.message,
      });
      return;
    }

    // Default error response
    response.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'An unexpected error occurred',
    });
  }
}
