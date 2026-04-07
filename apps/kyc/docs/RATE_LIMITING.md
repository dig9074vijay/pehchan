# OTP Rate Limiting Implementation

## Overview

This implementation provides a robust rate limiting solution for OTP (One-Time Password) requests to prevent spam and abuse. It uses Redis for distributed rate limiting with a sliding window counter algorithm.

## Features

- **Per-user rate limiting**: Limited to 5 OTP requests per phone number
- **Time window**: 5-minute sliding window
- **Storage**: Redis with TTL for automatic cleanup
- **HTTP Status**: Returns `429 Too Many Requests` when limit exceeded
- **Error message**: "otp rate limit exceeded"
- **Graceful degradation**: Fails open if Redis is unavailable

## Architecture

### Components

1. **RateLimiter** (`src/utils/RateLimiter.ts`)
   - Core rate limiting logic
   - Sliding window counter algorithm
   - Redis-backed with TTL

2. **RateLimitError** (`src/classes/RateLimitError.ts`)
   - Custom error class for rate limit violations
   - Contains HTTP 429 status code
   - Includes reset time and remaining attempts

3. **RateLimitErrorHandler** (`src/middlewares/RateLimitErrorHandler.ts`)
   - Global error handler middleware
   - Catches `RateLimitError` and returns proper 429 response
   - Includes retry-after information

4. **RedisService** (`src/services/RedisService.ts`)
   - Enhanced with `ttl()` and `expire()` methods
   - Manages Redis connections
   - Provides atomic operations

## Configuration

```typescript
const OTP_RATE_LIMIT_CONFIG = {
    maxRequests: 5,        // Maximum requests allowed
    windowSeconds: 300,    // 5 minutes time window
    keyPrefix: "otp_rate_limit"  // Redis key prefix
};
```

## API Endpoints Affected

### POST /onboarding/login
When OTP verification is required:
- **Rate limited**: Yes
- **Identifier**: Mobile number
- **Response** (success):
  ```json
  {
    "success": true,
    "requiresOTP": true,
    "userId": "user_123",
    "message": "OTP sent to your registered contact. 4 attempts remaining."
  }
  ```
- **Response** (rate limited):
  ```json
  {
    "success": false,
    "error": "Too Many Requests",
    "message": "otp rate limit exceeded",
    "retryAfter": 280,
    "resetTime": 1735123456789,
    "remaining": 0
  }
  ```

### POST /onboarding/resend-otp
- **Rate limited**: Yes
- **Identifier**: Mobile number
- **Request body**:
  ```json
  {
    "userId": "user_123",
    "mobile": "+1234567890"
  }
  ```

## Redis Keys

Rate limit counters are stored in Redis with the following key format:

```
otp_rate_limit:<mobile_number>
```

**Example:**
```
otp_rate_limit:+1234567890
```

**TTL:** 300 seconds (5 minutes)

## How It Works

### Sliding Window Counter Algorithm

1. **First Request**:
   - Key doesn't exist in Redis
   - Create key with value `1`
   - Set TTL to 300 seconds
   - Return: allowed = true, remaining = 4

2. **Subsequent Requests** (within window):
   - Increment counter
   - Return: allowed = true, remaining = (5 - current_count)

3. **Limit Exceeded**:
   - Counter >= 5
   - Get TTL for reset time
   - Throw `RateLimitError`
   - Return 429 with retry-after

4. **Window Expired**:
   - Redis key auto-deleted by TTL
   - Next request starts new window

### Error Flow

```
Request → Controller → Service
                ↓
        Rate Limiter Check
                ↓
        Limit Exceeded?
                ↓
        throw RateLimitError
                ↓
    RateLimitErrorHandler
                ↓
        HTTP 429 Response
```

## Usage Examples

### Successful OTP Request

```bash
curl -X POST http://localhost:3000/onboarding/login \
  -H "Content-Type: application/json" \
  -d '{"mobile": "+1234567890"}'
```

**Response** (200 OK):
```json
{
  "success": true,
  "requiresOTP": true,
  "userId": "user_123",
  "message": "OTP sent to your registered contact. 4 attempts remaining."
}
```

### Rate Limit Exceeded

After 5 requests within 5 minutes:

```bash
curl -X POST http://localhost:3000/onboarding/resend-otp \
  -H "Content-Type: application/json" \
  -d '{"userId": "user_123", "mobile": "+1234567890"}'
```

**Response** (429 Too Many Requests):
```json
{
  "success": false,
  "error": "Too Many Requests",
  "message": "otp rate limit exceeded",
  "retryAfter": 280,
  "resetTime": 1735123456789,
  "remaining": 0
}
```

### Resend OTP

```bash
curl -X POST http://localhost:3000/onboarding/resend-otp \
  -H "Content-Type: application/json" \
  -d '{"userId": "user_123", "mobile": "+1234567890"}'
```

## Environment Variables

Required Redis configuration in `.env`:

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_USERNAME=your_username
REDIS_PASSWORD=your_password
APP_PORT=3000
```

## Best Practices Implemented

### ✓ Security
- Per-user identification (mobile number)
- Configurable rate limits
- Automatic key expiration
- Fail-safe mode (allows requests if Redis down)

### ✓ Performance
- Atomic Redis operations
- Efficient sliding window algorithm
- Minimal memory footprint with TTL
- No database queries for rate limiting

### ✓ User Experience
- Clear error messages
- Remaining attempts counter
- Retry-after information
- Reset time provided

### ✓ Observability
- Comprehensive error logging
- Remaining attempts tracking
- Reset time calculation
- HTTP standard compliance (429 status)

## Testing

### Manual Testing

1. **Test normal flow**:
   ```bash
   for i in {1..3}; do
     curl -X POST http://localhost:3000/onboarding/login \
       -H "Content-Type: application/json" \
       -d '{"mobile": "+1234567890"}'
     echo ""
   done
   ```

2. **Test rate limit**:
   ```bash
   for i in {1..6}; do
     curl -X POST http://localhost:3000/onboarding/login \
       -H "Content-Type: application/json" \
       -d '{"mobile": "+1234567890"}'
     echo ""
   done
   ```

3. **Check Redis keys**:
   ```bash
   redis-cli
   > KEYS otp_rate_limit:*
   > TTL otp_rate_limit:+1234567890
   > GET otp_rate_limit:+1234567890
   ```

### Reset Rate Limit (for testing)

You can manually reset a rate limit from Redis CLI:

```bash
redis-cli
> DEL otp_rate_limit:+1234567890
```

## Monitoring

### Metrics to Track

1. **Rate limit hits**: Number of 429 responses
2. **Average requests per user**: Distribution of OTP requests
3. **Redis availability**: Monitor fail-open scenarios
4. **TTL expiration**: Ensure keys are cleaned up

### Redis Monitoring

```bash
# Check current rate limit counters
redis-cli KEYS "otp_rate_limit:*"

# Monitor real-time commands
redis-cli MONITOR

# Get info about memory usage
redis-cli INFO memory
```

## Troubleshooting

### Issue: Rate limit not working

**Check:**
1. Redis connection:
   ```bash
   redis-cli PING
   ```
2. RedisService initialized:
   ```typescript
   redisService.initialize()
   ```
3. Middleware registered in index.ts

### Issue: Too strict rate limiting

**Solution:** Adjust configuration:
```typescript
const OTP_RATE_LIMIT_CONFIG = {
    maxRequests: 10,       // Increase limit
    windowSeconds: 600,    // Increase window to 10 minutes
    keyPrefix: "otp_rate_limit"
};
```

### Issue: Redis unavailable

**Behavior:** Rate limiter fails open (allows requests)

**Logs:**
```
Rate limiter error: [connection error]
Rate limiter unavailable, allowing request
```

## Future Enhancements

1. **Different limits per user tier**:
   - Premium users: 10 requests/5min
   - Regular users: 5 requests/5min

2. **Global rate limit**:
   - System-wide OTP limit (e.g., 1000/minute)

3. **IP-based rate limiting**:
   - Additional layer by IP address

4. **Exponential backoff**:
   - Increase window after repeated violations

5. **Analytics dashboard**:
   - Real-time rate limit metrics
   - Abuse detection alerts

## Additional Notes

- Rate limits are per mobile number, not per user ID
- Each phone number gets independent rate limiting
- Limits reset automatically after 5 minutes of no requests
- The implementation is production-ready and follows industry best practices
