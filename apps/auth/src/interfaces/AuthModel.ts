import { DeviceKeyAlgorithm } from '../enum/AuthEnum';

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
  deviceID?: string;
  deviceType?: MobileDeviceType;
  deviceModel?: string;
  osVersion?: string;
  appVersion?: string;
}

export interface SendOTPRequest {
  mobileNumber: string;
  deviceID?: string;
  deviceType?: MobileDeviceType;
  deviceModel?: string;
  osVersion?: string;
  appVersion?: string;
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
  mobileNumber: string;
  recipient: string;
  otpChannel: OTPChannel;
  otpValidated: boolean;
  lastRequestTime: number;
  expiresAt: number;
  attempts: number;
  device: MobileDeviceMetadata;
  deviceFingerprintHash: string;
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
