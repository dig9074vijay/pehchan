export enum TwoFactorAuthPreference {
  OTP = 'otp',
  MPIN = 'mpin',
  Biometric = 'biometric',
}

export enum DeviceKeyAlgorithm {
  ED25519 = 'ed25519',
  RSA_2048 = 'rsa-2048',
}

export enum UserDeviceStatus {
  ACTIVE = 'active',
  REVOKED = 'revoked',
  LOCKED = 'locked',
}

export enum LocalAuthMethod {
  MPIN = 'mpin',
  BIOMETRIC = 'biometric',
}

export enum AuthChallengeType {
  MPIN = 'mpin',
  BIOMETRIC = 'biometric',
}

export enum AuthChallengeStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  EXPIRED = 'expired',
  FAILED = 'failed',
}

export enum JWTPayloadType {
  ACCESS = 'access',
  REFRESH = 'refresh',
  MPIN_SETUP = 'mpin_setup',
}
