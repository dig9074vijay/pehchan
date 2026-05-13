import { DeviceKeyAlgorithm, LocalAuthMethod, TwoFactorAuthPreference } from '../enum/AuthEnum';

export enum OTPErrorType {
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  REQUEST_TOO_EARLY = 'REQUEST_TOO_EARLY',
  USER_BLOCKED = 'USER_BLOCKED',
  PASSWORD_RESET_REQUIRED = 'PASSWORD_RESET_REQUIRED',
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  INVALID_OR_EXPIRED_REQUEST = 'INVALID_OR_EXPIRED_REQUEST',
  REQUEST_EXPIRED = 'REQUEST_EXPIRED',
  MAX_RESEND_ATTEMPTS_EXCEEDED = 'MAX_RESEND_ATTEMPTS_EXCEEDED',
  INVALID_OTP_CHANNEL = 'INVALID_OTP_CHANNEL',
  INVALID_DEVICE_CONTEXT = 'INVALID_DEVICE_CONTEXT',
  DEVICE_FINGERPRINT_MISMATCH = 'DEVICE_FINGERPRINT_MISMATCH',
}

export enum TwoFaErrorType {
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  USER_BLOCKED = 'USER_BLOCKED',
  PASSWORD_RESET_REQUIRED = 'PASSWORD_RESET_REQUIRED',
  DEVICE_NOT_REGISTERED = 'DEVICE_NOT_REGISTERED',
  DEVICE_LOCKED = 'DEVICE_LOCKED',
  INVALID_PUBLIC_KEY = 'INVALID_PUBLIC_KEY',
  INVALID_OR_EXPIRED_CHALLENGE = 'INVALID_OR_EXPIRED_CHALLENGE',
  INVALID_SIGNATURE = 'INVALID_SIGNATURE',
  DEVICE_FINGERPRINT_MISMATCH = 'DEVICE_FINGERPRINT_MISMATCH',
  BIOMETRIC_REQUIRED = 'BIOMETRIC_REQUIRED',
  BIOMETRIC_NOT_ENABLED = 'BIOMETRIC_NOT_ENABLED',
}

export enum MobileDeviceType {
  ANDROID = 'android',
  IOS = 'ios',
}

export interface MobileDeviceMetadata {
  deviceID: string;
  deviceType: MobileDeviceType;
  deviceModel: string;
  osVersion: string;
  appVersion: string;
}

export interface SendOTPRequest {
  mobileNumber: string;
  deviceID: string;
  deviceType: MobileDeviceType;
  deviceModel: string;
  osVersion: string;
  appVersion: string;
}

export interface ResendLoginOTPRequest {
  requestId: string;
}

export interface VerifyLoginOTPRequest {
  requestId: string;
  otp: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export enum OTPChannel {
  SMS = 'sms',
  EMAIL = 'email',
}

export interface OTPContext {
  requestId: string;
  userID: string;
  email: string;
  mobileNumber: string;
  otp: string;
  recipient: string;
  otpChannel: OTPChannel;
  otpValidated: boolean;
  lastRequestTime: number;
  expiresAt: number;
  attempts: number;
  device: MobileDeviceMetadata;
  deviceFingerprintHash: string;
}

export interface SendOTPData {
  success: boolean;
  message: string;
  requestId?: string;
  mobileNumber?: string;
  recipient?: string;
  twoFaPreference?: TwoFactorAuthPreference;
  user?: {
    userId: string;
    name?: string;
    image?: string;
  };
  errorType?: OTPErrorType;
  isBlocked?: boolean;
  resetRequired?: boolean;
  setupToken?: string;
  setupExpiresIn?: number;
}

export interface RefreshTokenData {
  success: boolean;
  message: string;
  user?: {
    userId: string;
    name?: string;
    image?: string;
  };
  authToken: string;
  refreshToken: string;
  sessionToken: string;
  sessionId: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshExpiresIn: number;
}

export interface CreateUserRequest {
  mobileNumber: string;
  email?: string;
}

export interface CreateUserData {
  success: boolean;
  message: string;
  user?: {
    userId: string;
    mobileNumber: string;
    name?: string;
    email?: string;
    image?: string;
  };
  errorType?: CreateUserErrorType;
}

export interface RegisterMPINDeviceRequest {
  publicKey: string;
  keyAlgorithm?: DeviceKeyAlgorithm;
}

export interface TwoFaChallengeRequest {
  mobileNumber: string;
  deviceId: string;
  publicKeyId: string;
}

export interface TwoFaVerifyRequest {
  challengeId: string;
  deviceId: string;
  signature: string;
  publicKeyId: string;
}

export interface EnableBiometricRequest {
  publicKeyId: string;
}

export interface ResetMPINDeviceRequest {
  publicKey: string;
  keyAlgorithm?: DeviceKeyAlgorithm;
}

export interface RevokeMPINDeviceRequest {
  publicKeyId?: string;
  revokeAllSessions?: boolean;
}

export interface MPINAuthData {
  success: boolean;
  message: string;
  errorType?: TwoFaErrorType;
  lockedUntil?: number;
  remainingAttempts?: number;
  challengeId?: string;
  nonce?: string;
  expiresIn?: number;
  publicKeyId?: string;
  authMethod?: LocalAuthMethod;
  biometricEnabled?: boolean;
  biometricRequired?: boolean;
  biometricSetupToken?: string;
  biometricSetupExpiresIn?: number;
  authToken?: string;
  refreshToken?: string;
  sessionToken?: string;
  sessionId?: string;
  tokenType?: 'Bearer';
  refreshExpiresIn?: number;
  user?: {
    userId: string;
  };
}

export enum CreateUserErrorType {
  USER_ALREADY_EXISTS = 'USER_ALREADY_EXISTS',
  ERROR_CREATING_USER = 'ERROR_CREATING_USER',
}
