# Device-bound MPIN authentication

## Backend structure

```text
apps/auth/src
  controllers/AuthController.ts
  services/MPINService.ts
  services/BiometricService.ts
  services/DeviceAuthChallengeService.ts
  services/CryptoSignatureService.ts
  services/AuditLogService.ts
  entity/User.ts
  entity/UserDevice.ts
  entity/AuthChallenge.ts
  entity/AuthSession.ts
  entity/AuditLog.ts
  repository/UserDeviceRepository.ts
  repository/AuthChallengeRepository.ts
  repository/AuditLogRepository.ts
  middlewares/AuthValidationMiddleware.ts
```

## Endpoints

`POST /auth/mpin/register`

Authenticated with the short-lived `setupToken` returned by OTP verification. Registers the device public key and returns `publicKeyId`. This endpoint does not issue app-access tokens.

`POST /auth/verify-otp`

OTP verification proves the mobile number and returns only:

```json
{
  "setupToken": "short-lived-token",
  "setupExpiresIn": 600,
  "nextStep": "mpin_setup"
}
```

It must not return normal app access or refresh tokens.

`POST /auth/mpin/challenge`

Body:

```json
{
  "mobileNumber": "9999999999",
  "deviceId": "device-123",
  "publicKeyId": "uuid-public-key-id"
}
```

Response:

```json
{
  "challengeId": "uuid-challenge-id",
  "nonce": "base64url-random-nonce",
  "expiresIn": 120,
  "authMethod": "mpin"
}
```

`POST /auth/mpin/verify`

Body:

```json
{
  "challengeId": "uuid-challenge-id",
  "deviceId": "device-123",
  "signature": "base64url-signature",
  "publicKeyId": "uuid-public-key-id"
}
```

If biometric is enabled for the device, success issues access token, refresh token, session token, and a session record.

If biometric is not enabled, success returns `biometricRequired: true` and a short-lived `biometricSetupToken`, but no app-access tokens.

`POST /auth/biometric/enable`

Authenticated with `setupToken` or `biometricSetupToken`. Marks biometric as enabled for the registered device. This endpoint does not issue app-access tokens.

`POST /auth/biometric/challenge` and `POST /auth/biometric/verify`

Same nonce/signature model as MPIN, but the server requires `biometricEnabled = true`. On successful signature verification, the backend issues app-access tokens.
