import { Service, Inject } from 'typedi';
import { RedisService } from '../services/RedisService';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  message?: string;
}

export interface RateLimitConfig {
  maxRequests: number;
  windowSeconds: number;
  keyPrefix: string;
}

@Service()
export class RateLimiter {
  @Inject()
  private redisService!: RedisService;

  /**
   * Check if the request should be allowed based on rate limiting rules
   * Uses sliding window counter algorithm with Redis
   *
   * @param identifier - Unique identifier for the rate limit (e.g., phone number, user ID)
   * @param config - Rate limit configuration
   * @returns RateLimitResult with allowed status and metadata
   */
  async checkLimit(identifier: string, config: RateLimitConfig): Promise<RateLimitResult> {
    const key = `${config.keyPrefix}:${identifier}`;
    const now = Date.now();
    const windowMs = config.windowSeconds * 1000;
    console.log('>>>>identi', identifier, key);
    try {
      // Get current count
      const currentCount = await this.redisService.get(key);
      const count = currentCount ? parseInt(currentCount, 10) : 0;

      // Check if limit exceeded
      if (count >= config.maxRequests) {
        // Get TTL to calculate reset time
        const ttl = await this.getTTL(key);
        const resetTime = ttl > 0 ? now + ttl * 1000 : now + windowMs;

        return {
          allowed: false,
          remaining: 0,
          resetTime,
          message: `Rate limit exceeded. Try again in ${Math.ceil(ttl)} seconds.`,
        };
      }

      // Increment counter
      const newCount = await this.redisService.incr(key);

      // Set expiry on first request (when count was 0)
      if (newCount === 1) {
        await this.setExpiry(key, config.windowSeconds);
      }

      const remaining = Math.max(0, config.maxRequests - newCount);
      const ttl = await this.getTTL(key);
      const resetTime = ttl > 0 ? now + ttl * 1000 : now + windowMs;

      return {
        allowed: true,
        remaining,
        resetTime,
      };
    } catch (error) {
      console.error('Rate limiter error:', error);
      // Fail open: allow request if Redis is down
      return {
        allowed: true,
        remaining: config.maxRequests - 1,
        resetTime: now + windowMs,
        message: 'Rate limiter unavailable, allowing request',
      };
    }
  }

  /**
   * Reset rate limit for a specific identifier
   */
  async resetLimit(identifier: string, keyPrefix: string): Promise<boolean> {
    const key = `${keyPrefix}:${identifier}`;
    try {
      await this.redisService.del(key);
      return true;
    } catch (error) {
      console.error('Error resetting rate limit:', error);
      return false;
    }
  }

  /**
   * Get current count for an identifier
   */
  async getCurrentCount(identifier: string, keyPrefix: string): Promise<number> {
    const key = `${keyPrefix}:${identifier}`;
    try {
      const count = await this.redisService.get(key);
      return count ? parseInt(count, 10) : 0;
    } catch (error) {
      console.error('Error getting current count:', error);
      return 0;
    }
  }

  /**
   * Get TTL for a key (in seconds)
   */
  private async getTTL(key: string): Promise<number> {
    try {
      const ttl = await this.redisService.ttl(key);
      return ttl > 0 ? ttl : 0;
    } catch (error) {
      console.error('Error getting TTL:', error);
      return 0;
    }
  }

  /**
   * Set expiry for a key
   */
  private async setExpiry(key: string, seconds: number): Promise<void> {
    try {
      await this.redisService.expire(key, seconds);
    } catch (error) {
      console.error('Error setting expiry:', error);
    }
  }
}
