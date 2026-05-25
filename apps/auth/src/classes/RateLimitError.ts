/**
 * Custom error class for rate limit exceeded scenarios
 */
export class RateLimitError extends Error {
  public statusCode: number;
  public resetTime: number;
  public remaining: number;

  constructor(message: string, resetTime: number, remaining: number = 0) {
    super(message);
    this.name = 'RateLimitError';
    this.statusCode = 429;
    this.resetTime = resetTime;
    this.remaining = remaining;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, RateLimitError);
    }
  }
}
