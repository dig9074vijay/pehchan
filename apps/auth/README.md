# Authentication Service

Node.js, Express.js, TypeScript, PostgreSQL, Redis authentication service for mobile clients.

This service is designed for a fintech-style mobile app where OTP proves phone ownership, but app access is granted only after device-bound cryptographic authentication through MPIN or biometric unlock.

## Core Principle

`/auth/verify-otp` must not issue app-access tokens.

OTP verification only returns a short-lived setup token. This prevents users from bypassing MPIN or biometric authentication after proving their phone number. App-access tokens are issued only by:

- `POST /auth/mpin/verify`, when biometric is already enabled for the device
- `POST /auth/biometric/verify`

MPIN and biometric are implemented as local private-key unlock flows. The backend never receives the MPIN and never receives biometric data. The mobile OS unlocks the private key locally, the client signs a server nonce, and the backend verifies the signature with the registered public key.

## High-Level Flows

### First Visit

```text
Mobile number OTP verification
  -> /auth/verify-otp returns setupToken
  -> user sets MPIN locally
  -> app creates device key pair
  -> /auth/mpin/register stores public key
  -> show enable biometric screen
  -> /auth/biometric/enable marks device biometric enabled
  -> next login can use biometric
```

### Next Visits: Biometric Not Enabled

```text
User enters MPIN
  -> app unlocks private key locally
  -> /auth/mpin/challenge returns nonce
  -> app signs nonce
  -> /auth/mpin/verify verifies signature
  -> backend returns biometricRequired + biometricSetupToken, no app tokens
  -> client must show enable biometric screen
  -> app access remains blocked until biometric is enabled
```

### Next Visits: Biometric Enabled

```text
Show biometric screen
  -> OS biometric unlocks private key locally
  -> /auth/biometric/challenge returns nonce
  -> app signs nonce
  -> /auth/biometric/verify returns app tokens
  -> user can access app
```

### Biometric Enabled but User Skips Biometric

```text
User taps skip biometric
  -> user enters MPIN
  -> MPIN unlocks private key locally
  -> /auth/mpin/challenge
  -> /auth/mpin/verify
  -> because biometric is already enabled, backend returns app tokens
  -> user can access app
```

## Why Challenge API Exists

The challenge API is the server asking the app: "Prove that you currently have access to the private key on this exact device."

It exists so the app does not send MPIN to the backend. The MPIN stays local. The backend only sees a cryptographic proof.

Basic analogy:

```text
Backend: "Here is a random sentence I just created: ABC123. Sign it."
App:     "I unlocked my private key using MPIN/biometric and signed ABC123."
Backend: "I checked the signature using your stored public key. It is valid, fresh, and unused. You may enter."
```

The random sentence is called a `nonce`. In this service the nonce is created by:

- `POST /auth/mpin/challenge`
- `POST /auth/biometric/challenge`

The signed proof is verified by:

- `POST /auth/mpin/verify`
- `POST /auth/biometric/verify`

### Why Not Directly Call Verify?

If there is no challenge, the app has nothing fresh to sign.

That creates replay risk. An attacker who captures an old signature could try sending it again. With a challenge, every login has a new random nonce that:

- expires quickly
- can be used only once
- is tied to `userId`, `deviceId`, `publicKeyId`, and auth method

So an old signature becomes useless.

### What Actually Happens at Low Level?

During MPIN setup:

```text
1. User enters MPIN on app.
2. App generates public/private key pair.
3. App stores private key securely on device.
4. Private key usage is protected locally by MPIN or OS secure unlock.
5. App sends public key to backend.
6. Backend stores public key as publicKeyId.
```

During MPIN login:

```text
1. User enters MPIN.
2. App asks backend for a challenge.
3. Backend creates random nonce, stores it as pending, and returns it.
4. App unlocks private key locally using MPIN.
5. App signs nonce with private key.
6. App sends challengeId + signature + publicKeyId.
7. Backend loads stored nonce and public key.
8. Backend verifies signature.
9. Backend marks challenge used.
10. Backend decides whether to issue tokens or require biometric setup.
```

During biometric login:

```text
1. App shows biometric prompt.
2. OS unlocks private key only if biometric succeeds.
3. App asks backend for biometric challenge.
4. Backend returns nonce.
5. App signs nonce with private key.
6. Backend verifies signature and biometric-enabled device state.
7. Backend issues app tokens.
```

## Flow Diagrams

### High-Level Product Flow

```mermaid
flowchart TD
  A[Open App] --> B{First Visit?}
  B -->|Yes| C[Mobile OTP Verification]
  C --> D[Verify OTP]
  D --> E[Receive setupToken]
  E --> F[Set MPIN Locally]
  F --> G[Generate Device Key Pair]
  G --> H[Register Public Key]
  H --> I[Enable Biometric Screen]
  I --> J[Enable Biometric]
  J --> K[Next Login Uses Biometric]

  B -->|No| L{Biometric Enabled?}
  L -->|Yes| M[Show Biometric Screen]
  M --> N{User Uses Biometric?}
  N -->|Yes| O[Biometric Challenge + Verify]
  O --> P[Issue App Tokens]
  N -->|Skip| Q[Enter MPIN]
  Q --> R[MPIN Challenge + Verify]
  R --> P

  L -->|No| S[Enter MPIN]
  S --> T[MPIN Challenge + Verify]
  T --> U[Return biometricRequired, No App Tokens]
  U --> I
```

### Low-Level MPIN Challenge Flow

```mermaid
sequenceDiagram
  participant User
  participant App
  participant Keystore as Device Keystore/Keychain
  participant API as Auth Backend
  participant DB as PostgreSQL

  User->>App: Enter MPIN
  App->>API: POST /auth/mpin/challenge
  API->>API: Generate random nonce
  API->>DB: Store challenge as pending
  API-->>App: challengeId + nonce + expiresIn
  App->>Keystore: Unlock private key using MPIN
  Keystore-->>App: Allow signing
  App->>App: Sign nonce with private key
  App->>API: POST /auth/mpin/verify with signature
  API->>DB: Load challenge and public key
  API->>API: Verify signature with public key
  API->>DB: Mark challenge used
  alt Biometric already enabled
    API->>DB: Create session
    API-->>App: authToken + refreshToken + sessionToken
  else Biometric not enabled
    API-->>App: biometricRequired + biometricSetupToken, no app tokens
  end
```

### Low-Level Biometric Challenge Flow

```mermaid
sequenceDiagram
  participant User
  participant App
  participant OS as Biometric/OS Secure Unlock
  participant API as Auth Backend
  participant DB as PostgreSQL

  App->>User: Show biometric prompt
  User->>OS: Face ID / Touch ID / Fingerprint
  OS-->>App: Private key use allowed
  App->>API: POST /auth/biometric/challenge
  API->>DB: Confirm biometricEnabled=true
  API->>API: Generate random nonce
  API->>DB: Store biometric challenge as pending
  API-->>App: challengeId + nonce + expiresIn
  App->>App: Sign nonce with private key
  App->>API: POST /auth/biometric/verify
  API->>DB: Load challenge and public key
  API->>API: Verify signature
  API->>DB: Mark challenge used and create session
  API-->>App: authToken + refreshToken + sessionToken
```

### Token-Issuing Rules

```mermaid
flowchart LR
  OTP[/verify-otp/] --> Setup[setupToken only]
  Register[/mpin/register/] --> Key[publicKeyId only]
  MpinVerify[/mpin/verify/]
  BioVerify[/biometric/verify/]

  MpinVerify --> BioOff{biometricEnabled?}
  BioOff -->|No| BioSetup[biometricSetupToken only]
  BioOff -->|Yes| Tokens[App Tokens]
  BioVerify --> Tokens

  Setup -. no app access .-> Blocked[Cannot access app]
  BioSetup -. no app access .-> Blocked
```

## Client Responsibilities

The mobile client must:

- Generate a device key pair during MPIN setup.
- Store the private key in platform secure storage:
  - Android: Android Keystore
  - iOS: Keychain / Secure Enclave capable APIs where available
- Protect private-key use with local MPIN or biometric unlock.
- Send only the public key to the backend.
- Sign server-provided nonces with the private key.
- Never send MPIN or biometric data to the backend.
- Block app access when backend returns `biometricRequired: true` without app tokens.

## Required Headers

Most mobile endpoints require device headers:

```http
x-device-id: stable-device-id
x-device-type: android | ios
x-device-model: Pixel 8
x-os-version: 15
x-app-version: 1.0.0
```

Authenticated app routes also require:

```http
Authorization: Bearer <authToken>
x-session-token: <sessionToken>
```

MPIN setup and biometric enable routes require:

```http
Authorization: Bearer <setupToken-or-biometricSetupToken>
```

## Tokens

### setupToken

Returned by `/auth/verify-otp`. Used only to register the MPIN device key or enable biometric. It is short lived and device-bound using the device fingerprint hash.

It is not an app-access token.

### biometricSetupToken

Returned by `/auth/mpin/verify` when MPIN is valid but biometric is not enabled. Used only to call `/auth/biometric/enable`.

It is not an app-access token.

### authToken

JWT access token for app APIs. Short expiry, default 15 minutes.

### refreshToken

JWT refresh token. It is rotated on every refresh. Reuse detection revokes the session.

### sessionToken

Opaque token stored by the client and sent in `x-session-token`. The backend stores only its hash.

## Endpoint Contract

All routes are under the `/auth` prefix.

### `GET /auth/health`

Health check.

Response:

```json
{
  "success": true,
  "message": "Auth service is healthy",
  "timestamp": "2026-05-01T00:00:00.000Z"
}
```

### `POST /auth/send-otp`

Starts OTP verification for a known user.

Request:

```json
{
  "mobileNumber": "9999999999",
  "deviceID": "device-123",
  "deviceType": "android",
  "deviceModel": "Pixel 8",
  "osVersion": "15",
  "appVersion": "1.0.0"
}
```

Response:

```json
{
  "success": true,
  "message": "OTP sent to user",
  "requestId": "request-id"
}
```

Possible errors:

- `429`: OTP rate limit exceeded
- `425`: OTP requested too early
- `403`: user blocked
- `400`: user not found or password reset required

### `POST /auth/resend-otp`

Resends OTP for the same OTP request. Requires mobile device headers.

Request:

```json
{
  "requestId": "request-id"
}
```

Response:

```json
{
  "success": true,
  "message": "OTP resent to user",
  "requestId": "request-id"
}
```

### `POST /auth/verify-otp`

Verifies OTP. This endpoint proves phone ownership only.

Important: this endpoint does not return `authToken`, `refreshToken`, `sessionToken`, or `sessionId`.

Request:

```json
{
  "requestId": "request-id",
  "otp": "123456"
}
```

Response:

```json
{
  "success": true,
  "message": "OTP verified successfully; MPIN setup required",
  "setupToken": "short-lived-setup-token",
  "setupExpiresIn": 600,
  "nextStep": "mpin_setup",
  "user": {
    "userId": "user-uuid"
  }
}
```

Client behavior:

- Store `setupToken` only long enough to register MPIN or enable biometric.
- Do not treat this as logged-in app access.
- Show MPIN setup UI.

### `POST /auth/mpin/register`

Registers the current device public key after OTP verification. Requires mobile headers and `Authorization: Bearer <setupToken>`.

The client generates the key pair locally after the user sets MPIN. The private key stays on device. The public key is sent here.

Request:

```json
{
  "publicKey": "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----",
  "keyAlgorithm": "rsa-2048"
}
```

`keyAlgorithm` defaults to `ed25519` if omitted. Current mobile examples use `rsa-2048` because platform support is more consistent.

Response:

```json
{
  "success": true,
  "message": "mpin device registered successfully",
  "publicKeyId": "public-key-uuid",
  "biometricRequired": true,
  "biometricEnabled": false,
  "user": {
    "userId": "user-uuid"
  }
}
```

Client behavior:

- Persist `publicKeyId` locally.
- Show enable biometric screen.
- Do not unlock app access yet.

### `POST /auth/mpin/challenge`

Creates a short-lived, single-use nonce challenge for MPIN authentication.

Request:

```json
{
  "mobileNumber": "9999999999",
  "deviceId": "device-123",
  "publicKeyId": "public-key-uuid"
}
```

Response:

```json
{
  "challengeId": "challenge-uuid",
  "nonce": "base64url-random-nonce",
  "expiresIn": 120,
  "authMethod": "mpin"
}
```

Client behavior:

- Unlock private key locally with MPIN.
- Sign `nonce` bytes as UTF-8.
- Send signature to `/auth/mpin/verify`.

### `POST /auth/mpin/verify`

Verifies signed MPIN challenge.

Request:

```json
{
  "challengeId": "challenge-uuid",
  "deviceId": "device-123",
  "signature": "base64url-signature",
  "publicKeyId": "public-key-uuid"
}
```

If biometric is not enabled:

```json
{
  "success": true,
  "message": "mpin verified; biometric setup required",
  "biometricRequired": true,
  "biometricEnabled": false,
  "biometricSetupToken": "short-lived-token",
  "biometricSetupExpiresIn": 600,
  "user": {
    "userId": "user-uuid"
  }
}
```

No app tokens are returned in this case.

If biometric is already enabled:

```json
{
  "success": true,
  "message": "mpin verified successfully",
  "authMethod": "mpin",
  "biometricEnabled": true,
  "authToken": "jwt-access-token",
  "refreshToken": "jwt-refresh-token",
  "sessionToken": "opaque-session-token",
  "sessionId": "session-id",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "refreshExpiresIn": 2592000,
  "user": {
    "userId": "user-uuid"
  }
}
```

Security behavior:

- Challenge is single-use.
- Challenge expires in 120 seconds by default.
- Invalid signatures increment failed attempts.
- Device locks after 5 failed attempts by default.

### `POST /auth/biometric/enable`

Marks biometric enabled for the registered device. Requires mobile headers and `Authorization: Bearer <setupToken-or-biometricSetupToken>`.

Request:

```json
{
  "publicKeyId": "public-key-uuid"
}
```

Response:

```json
{
  "success": true,
  "message": "biometric enabled successfully",
  "biometricEnabled": true,
  "publicKeyId": "public-key-uuid",
  "user": {
    "userId": "user-uuid"
  }
}
```

Client behavior:

- After this succeeds, future visits should show biometric verification first.
- This endpoint still does not return app access tokens.

### `POST /auth/biometric/challenge`

Creates a nonce challenge for biometric authentication. The backend requires biometric to be enabled for the device.

Request:

```json
{
  "mobileNumber": "9999999999",
  "deviceId": "device-123",
  "publicKeyId": "public-key-uuid"
}
```

Response:

```json
{
  "challengeId": "challenge-uuid",
  "nonce": "base64url-random-nonce",
  "expiresIn": 120,
  "authMethod": "biometric"
}
```

### `POST /auth/biometric/verify`

Verifies the biometric signed challenge and returns app tokens.

Request:

```json
{
  "challengeId": "challenge-uuid",
  "deviceId": "device-123",
  "signature": "base64url-signature",
  "publicKeyId": "public-key-uuid"
}
```

Response:

```json
{
  "success": true,
  "message": "mpin verified successfully",
  "authMethod": "biometric",
  "biometricEnabled": true,
  "authToken": "jwt-access-token",
  "refreshToken": "jwt-refresh-token",
  "sessionToken": "opaque-session-token",
  "sessionId": "session-id",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "refreshExpiresIn": 2592000,
  "user": {
    "userId": "user-uuid"
  }
}
```

Note: biometric is verified by the OS locally. The backend verifies only that the device private key signed the challenge.

### `POST /auth/refresh-token`

Rotates refresh token and returns new token pair. Requires mobile headers and `x-session-token`.

Request:

```json
{
  "refreshToken": "jwt-refresh-token"
}
```

Response:

```json
{
  "success": true,
  "message": "token refreshed successfully",
  "authToken": "new-jwt-access-token",
  "refreshToken": "new-jwt-refresh-token",
  "sessionToken": "same-session-token",
  "sessionId": "session-id",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "refreshExpiresIn": 2592000,
  "user": {
    "userId": "user-uuid"
  }
}
```

### `GET /auth/verify-token`

Verifies current app auth session. Requires mobile headers, `Authorization`, and `x-session-token`.

Response:

```json
{
  "success": true,
  "message": "token verified successfully",
  "data": {
    "userId": "user-uuid",
    "sessionId": "session-id",
    "deviceType": "android",
    "deviceID": "device-123"
  }
}
```

### `POST /auth/logout`

Revokes the current session.

Response:

```json
{
  "success": true,
  "message": "logged out successfully"
}
```

### `POST /auth/mpin/reset`

Rotates the registered MPIN device key for an authenticated app session. Requires normal app auth.

Request:

```json
{
  "publicKey": "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----",
  "keyAlgorithm": "rsa-2048"
}
```

Response:

```json
{
  "success": true,
  "message": "mpin device registered successfully",
  "publicKeyId": "new-public-key-uuid",
  "user": {
    "userId": "user-uuid"
  }
}
```

### `POST /auth/mpin/revoke`

Revokes one or all MPIN device keys and revokes sessions.

Request:

```json
{
  "publicKeyId": "public-key-uuid",
  "revokeAllSessions": true
}
```

Response:

```json
{
  "success": true,
  "message": "mpin device revoked successfully",
  "user": {
    "userId": "user-uuid"
  }
}
```

### `POST /auth/create-user`

Creates a user record. Intended for admin/internal setup unless product explicitly exposes signup.

Request:

```json
{
  "mobileNumber": "9999999999",
  "email": "user@example.com"
}
```

## Cryptographic Contract

The server stores:

- `userId`
- `deviceId`
- `deviceType`
- `publicKeyPem`
- `keyAlgorithm`
- `deviceFingerprintHash`
- biometric enrollment status

The server never stores:

- MPIN
- MPIN hash
- biometric template
- private key

Supported algorithms:

- `ed25519`
- `rsa-2048`

For RSA clients:

- Signature algorithm: `SHA256withRSA`
- Encoding: base64url without padding
- Payload: raw nonce string bytes encoded as UTF-8

For Ed25519 clients:

- Signature algorithm: Ed25519
- Encoding: base64url without padding
- Payload: raw nonce string bytes encoded as UTF-8

## Security Controls

- OTP rate limit: 3 requests per hour by default
- OTP minimum resend interval: 30 seconds
- OTP/request context expiry: 5 minutes
- MPIN/biometric challenge expiry: 120 seconds
- Nonces are random and single-use
- Signature failures are tracked per device
- Device locks after 5 failed signature attempts
- Access token expiry: 15 minutes by default
- Refresh token expiry: 30 days by default
- Refresh token rotation on every refresh
- Refresh token reuse revokes the session
- Session token is opaque and stored hashed on the backend
- Device fingerprint is checked on setup, challenge, verify, refresh, and authenticated routes
- Audit logs are written for MPIN/biometric registration, success, and failure paths

## Database Tables

### `user`

Stores user identity and account status.

Important columns:

- `userId`
- `mobileNumber`
- `email`
- `blocked`
- `resetPassword`

### `user_devices`

Stores registered device public keys.

Important columns:

- `id`
- `userId`
- `deviceId`
- `deviceType`
- `keyAlgorithm`
- `publicKeyPem`
- `deviceFingerprintHash`
- `status`
- `failedAttempts`
- `lockedUntil`
- `biometricEnabled`
- `biometricEnabledAt`
- `lastUsedAt`

### `auth_challenges`

Stores nonce challenges.

Important columns:

- `id`
- `userId`
- `deviceId`
- `publicKeyId`
- `nonce`
- `authMethod`
- `status`
- `expiresAt`
- `usedAt`
- `failureReason`

### `user_sessions`

Stores active/revoked app sessions.

Important columns:

- `id`
- `userId`
- `sessionTokenHash`
- `refreshTokenHash`
- `currentRefreshId`
- `status`
- `deviceFingerprintHash`
- `expiresAt`
- `refreshExpiresAt`
- `revokedAt`
- `revokeReason`

### `audit_logs`

Stores auth events for investigation and compliance.

Important columns:

- `userId`
- `event`
- `status`
- `deviceId`
- `publicKeyId`
- `ipAddress`
- `userAgent`
- `metadata`

## Environment Variables

```env
NODE_ENV=development
APP_PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASS=postgres
DB_NAME=pehchan_auth

JWT_SECRET=change-me
JWT_ISSUER=pehchan-auth
JWT_AUDIENCE=pehchan-clients
ACCESS_TOKEN_EXPIRY=900
ACCESS_TOKEN_EXPIRY_SECONDS=900
REFRESH_TOKEN_EXPIRY=30d
REFRESH_TOKEN_TTL_SECONDS=2592000
SESSION_TTL_SECONDS=2592000
MPIN_SETUP_TOKEN_EXPIRY_SECONDS=600

MPIN_MAX_FAILED_ATTEMPTS=5
MPIN_LOCK_SECONDS=900
MPIN_CHALLENGE_EXPIRY_SECONDS=120
DEVICE_FINGERPRINT_SALT=change-me
```

## Local Development

Install dependencies from the repository root:

```bash
npm install
```

Run auth service:

```bash
cd apps/auth
npm run dev
```

Type-check:

```bash
cd apps/auth
npx tsc --project tsconfig.json --noEmit --ignoreDeprecations 6.0
```

Run migrations:

```bash
cd apps/auth
npm run migration:run:local
```

## Implementation Map

- Routes: `src/controllers/AuthController.ts`
- OTP, setup token, refresh, logout: `src/services/AuthService.ts`
- MPIN registration, challenge policy, reset, revoke: `src/services/MPINService.ts`
- Biometric enablement and biometric challenge policy: `src/services/BiometricService.ts`
- Shared nonce, device, signature, replay, lockout checks: `src/services/DeviceAuthChallengeService.ts`
- Signature verification: `src/services/CryptoSignatureService.ts`
- JWT and token hashing: `src/services/TokenService.ts`
- Session management and refresh rotation: `src/services/SessionService.ts`
- Request validation: `src/middlewares/AuthValidationMiddleware.ts`
- App auth middleware: `src/middlewares/AuthTokenMiddleware.ts`
- Device key storage: `src/entity/UserDevice.ts`
- Challenge storage: `src/entity/AuthChallenge.ts`
- Session storage: `src/entity/AuthSession.ts`
- Audit storage: `src/entity/AuditLog.ts`

## Mobile Examples

Sample key generation and signing code lives in:

- `mobile-examples/android/MpinCrypto.kt`
- `mobile-examples/ios/MpinCrypto.swift`

These examples generate RSA-2048 keys, store private keys in platform secure storage, and sign backend nonce challenges.
