# @pehchan/jwt-utils

Shared JWT utilities for Pehchan services.

## Installation

```bash
npm install @pehchan/jwt-utils
```

## Usage

### Basic Setup

```typescript
import { JWTUtils, createJWTUtils } from '@pehchan/jwt-utils';

// Create an instance with configuration
const jwtUtils = createJWTUtils({
  secret: process.env.JWT_SECRET!,
  expiresIn: '24h',
  issuer: 'pehchan-api',
  audience: 'pehchan-client',
});
```

### Generate Token

```typescript
const token = jwtUtils.generateToken({
  userId: 'user_123',
  email: 'user@example.com',
  role: 'customer',
});

console.log(token);
// eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Verify Token

```typescript
try {
  const payload = jwtUtils.verifyToken(token);
  console.log(payload.userId); // 'user_123'
} catch (error) {
  console.error('Token verification failed:', error.message);
}
```

### Extract from Authorization Header

```typescript
const authHeader = req.headers.authorization; // "Bearer eyJhbGc..."
const token = jwtUtils.extractTokenFromHeader(authHeader);

if (token) {
  const payload = jwtUtils.verifyToken(token);
  // Use payload
}
```

### Refresh Tokens

```typescript
// Generate refresh token (7 days default)
const refreshToken = jwtUtils.generateRefreshToken({
  userId: 'user_123',
});

// Or custom expiry
const customRefreshToken = jwtUtils.generateRefreshToken(
  { userId: 'user_123' },
  '30d'
);
```

### Check Token Expiry

```typescript
// Check if expired
if (jwtUtils.isTokenExpired(token)) {
  console.log('Token has expired');
}

// Get remaining time
const remainingSeconds = jwtUtils.getTokenExpiryTime(token);
console.log(`Token expires in ${remainingSeconds} seconds`);
```

### Decode Without Verification

```typescript
// Use cautiously - doesn't verify signature
const decoded = jwtUtils.decodeToken(token);
if (decoded) {
  console.log(decoded.userId);
}
```

## TypeDI Integration Example

```typescript
import { Service } from 'typedi';
import { JWTUtils } from '@pehchan/jwt-utils';

@Service()
export class AuthService {
  private jwtUtils: JWTUtils;

  constructor() {
    this.jwtUtils = new JWTUtils({
      secret: process.env.JWT_SECRET!,
      expiresIn: '24h',
    });
  }

  async login(userId: string): Promise<{ token: string; refreshToken: string }> {
    const token = this.jwtUtils.generateToken({ userId });
    const refreshToken = this.jwtUtils.generateRefreshToken({ userId });

    return { token, refreshToken };
  }

  verifyAuth(authHeader: string): string {
    const token = this.jwtUtils.extractTokenFromHeader(authHeader);
    if (!token) {
      throw new Error('No token provided');
    }

    const payload = this.jwtUtils.verifyToken(token);
    return payload.userId;
  }
}
```

## API Reference

### `JWTUtils` Class

#### Constructor
- `constructor(config: JWTConfig)` - Create instance with configuration

#### Methods
- `generateToken(payload, options?)` - Generate JWT token
- `verifyToken(token, options?)` - Verify and decode token
- `decodeToken(token)` - Decode without verification
- `generateRefreshToken(payload, expiresIn?)` - Generate refresh token
- `extractTokenFromHeader(authHeader)` - Extract token from Bearer header
- `isTokenExpired(token)` - Check if token is expired
- `getTokenExpiryTime(token)` - Get remaining time in seconds

### `JWTConfig` Interface

```typescript
interface JWTConfig {
  secret: string;          // JWT signing secret
  expiresIn?: string | number;  // Default expiry (e.g., '24h', 86400)
  issuer?: string;         // Token issuer
  audience?: string;       // Token audience
}
```

### `TokenPayload` Interface

```typescript
interface TokenPayload extends JwtPayload {
  userId: string;         // Required user ID
  [key: string]: any;     // Additional custom claims
}
```

## Environment Variables

```bash
JWT_SECRET=your-super-secret-key-change-in-production
```

## License

ISC
