import { IsBoolean, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Length } from 'class-validator';
import { Type } from 'class-transformer';
import { DeviceKeyAlgorithm, LocalAuthMethod, TwoFactorAuthPreference } from '../enum/AuthEnum';
import { MobileDeviceType, OTPErrorType, TwoFaErrorType } from '../interfaces/AuthModel';

// ---------------------------------------------------------------------------
// Request DTOs
// ---------------------------------------------------------------------------

export class SendOTPBody {
  @IsString()
  @IsNotEmpty()
  @Length(10, 10, { message: 'Mobile number must be exactly 10 digits' })
  mobileNumber!: string;

  @IsString()
  @IsOptional()
  deviceID?: string;

  @IsEnum(MobileDeviceType)
  @IsOptional()
  deviceType?: MobileDeviceType;

  @IsString()
  @IsOptional()
  deviceModel?: string;

  @IsString()
  @IsOptional()
  osVersion?: string;

  @IsString()
  @IsOptional()
  appVersion?: string;
}

export class ResendOTPBody {
  @IsString()
  @IsNotEmpty()
  requestId!: string;
}

export class VerifyOTPBody {
  @IsString()
  @IsNotEmpty()
  requestId!: string;

  @IsString()
  @IsNotEmpty()
  @Length(4, 6, { message: 'OTP must be between 4 and 6 digits' })
  otp!: string;
}

export class RegisterMPINBody {
  @IsString()
  @IsNotEmpty()
  publicKey!: string;

  @IsEnum(DeviceKeyAlgorithm)
  @IsOptional()
  keyAlgorithm?: DeviceKeyAlgorithm;
}

export class MPINChallengeBody {
  @IsString()
  @IsNotEmpty()
  mobileNumber!: string;

  @IsString()
  @IsNotEmpty()
  deviceId!: string;

  @IsString()
  @IsNotEmpty()
  publicKeyId!: string;
}

export class MPINVerifyBody {
  @IsString()
  @IsNotEmpty()
  challengeId!: string;

  @IsString()
  @IsNotEmpty()
  deviceId!: string;

  @IsString()
  @IsNotEmpty()
  signature!: string;

  @IsString()
  @IsNotEmpty()
  publicKeyId!: string;
}

export class EnableBiometricBody {
  @IsString()
  @IsNotEmpty()
  publicKeyId!: string;
}

export class ResetMPINBody {
  @IsString()
  @IsNotEmpty()
  publicKey!: string;

  @IsEnum(DeviceKeyAlgorithm)
  @IsOptional()
  keyAlgorithm?: DeviceKeyAlgorithm;
}

export class RevokeMPINBody {
  @IsString()
  @IsOptional()
  publicKeyId?: string;

  @IsBoolean()
  @IsOptional()
  revokeAllSessions?: boolean;
}

export class RefreshTokenBody {
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

export class ErrorResponse {
  @IsString()
  message!: string;
}

export class BlockedErrorResponse {
  @IsString()
  message!: string;

  @IsBoolean()
  isBlocked!: boolean;
}

export class LockedErrorResponse {
  @IsString()
  message!: string;

  @IsNumber()
  @IsOptional()
  lockedUntil?: number;
}

export class InvalidSignatureErrorResponse {
  @IsString()
  message!: string;

  @IsNumber()
  @IsOptional()
  remainingAttempts?: number;
}

export class HealthResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsString()
  timestamp!: string;
}

export class OTPSentResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsString()
  @IsOptional()
  requestId?: string;

  @IsOptional()
  errorType?: OTPErrorType;
}

export class OTPResentResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsString()
  @IsOptional()
  requestId?: string;

  @IsString()
  @IsOptional()
  recipient?: string;

  @IsOptional()
  errorType?: OTPErrorType;

  @IsOptional()
  twoFaPreference?: TwoFactorAuthPreference;
}

export class OTPVerifyResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsString()
  @IsOptional()
  token?: string;

  @IsOptional()
  errorType?: OTPErrorType;
}

export class ChallengeResponse {
  @IsString()
  challengeId!: string;

  @IsString()
  nonce!: string;

  @IsNumber()
  expiresIn!: number;

  @IsString()
  authMethod!: string;
}

export class AuthUserData {
  @IsString()
  userId!: string;
}

export class FullAuthResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsString()
  @IsOptional()
  authToken?: string;

  @IsString()
  @IsOptional()
  refreshToken?: string;

  @IsString()
  @IsOptional()
  sessionToken?: string;

  @IsString()
  @IsOptional()
  sessionId?: string;

  @IsString()
  @IsOptional()
  tokenType?: string;

  @IsNumber()
  @IsOptional()
  expiresIn?: number;

  @IsNumber()
  @IsOptional()
  refreshExpiresIn?: number;

  @IsBoolean()
  @IsOptional()
  biometricRequired?: boolean;

  @IsBoolean()
  @IsOptional()
  biometricEnabled?: boolean;

  @IsString()
  @IsOptional()
  biometricSetupToken?: string;

  @IsNumber()
  @IsOptional()
  biometricSetupExpiresIn?: number;

  @IsString()
  @IsOptional()
  authMethod?: string;

  @IsOptional()
  @Type(() => AuthUserData)
  user?: AuthUserData;
}

export class MPINRegisterResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsString()
  @IsOptional()
  publicKeyId?: string;

  @IsBoolean()
  biometricRequired!: boolean;

  @IsBoolean()
  biometricEnabled!: boolean;

  @IsOptional()
  @Type(() => AuthUserData)
  user?: AuthUserData;
}

export class BiometricEnableResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsBoolean()
  @IsOptional()
  biometricEnabled?: boolean;

  @IsString()
  @IsOptional()
  publicKeyId?: string;

  @IsOptional()
  @Type(() => AuthUserData)
  user?: AuthUserData;
}

export class MPINResetResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsString()
  @IsOptional()
  publicKeyId?: string;

  @IsOptional()
  @Type(() => AuthUserData)
  user?: AuthUserData;
}

export class MPINRevokeResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @Type(() => AuthUserData)
  user?: AuthUserData;
}

export class VerifyTokenSessionData {
  @IsString()
  userId!: string;

  @IsString()
  sessionId!: string;

  @IsString()
  deviceType!: string;

  @IsString()
  deviceID!: string;
}

export class VerifyTokenResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @Type(() => VerifyTokenSessionData)
  data?: VerifyTokenSessionData;
}

export class SimpleSuccessResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;
}

// ---------------------------------------------------------------------------
// TwoFaResult — single service result type for all MPIN / biometric operations
// Replaces MPINAuthData and is the single source of truth for 2FA service returns
// ---------------------------------------------------------------------------

export class TwoFaResult {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  errorType?: TwoFaErrorType;

  @IsNumber()
  @IsOptional()
  lockedUntil?: number;

  @IsNumber()
  @IsOptional()
  remainingAttempts?: number;

  @IsString()
  @IsOptional()
  challengeId?: string;

  @IsString()
  @IsOptional()
  nonce?: string;

  @IsNumber()
  @IsOptional()
  expiresIn?: number;

  @IsString()
  @IsOptional()
  publicKeyId?: string;

  @IsOptional()
  authMethod?: LocalAuthMethod;

  @IsBoolean()
  @IsOptional()
  biometricEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  biometricRequired?: boolean;

  @IsString()
  @IsOptional()
  biometricSetupToken?: string;

  @IsNumber()
  @IsOptional()
  biometricSetupExpiresIn?: number;

  @IsString()
  @IsOptional()
  authToken?: string;

  @IsString()
  @IsOptional()
  refreshToken?: string;

  @IsString()
  @IsOptional()
  sessionToken?: string;

  @IsString()
  @IsOptional()
  sessionId?: string;

  @IsString()
  @IsOptional()
  tokenType?: string;

  @IsNumber()
  @IsOptional()
  refreshExpiresIn?: number;

  @IsOptional()
  @Type(() => AuthUserData)
  user?: AuthUserData;
}

// ---------------------------------------------------------------------------
// Device header parameter constants (reused across @OpenAPI() decorators)
// ---------------------------------------------------------------------------

const DEVICE_HEADER_PARAMS = [
  { $ref: '#/components/parameters/XDeviceId' },
  { $ref: '#/components/parameters/XDeviceType' },
  { $ref: '#/components/parameters/XDeviceModel' },
  { $ref: '#/components/parameters/XOsVersion' },
  { $ref: '#/components/parameters/XAppVersion' },
] as any;

const OPTIONAL_DEVICE_HEADER_PARAMS = [
  { in: 'header', name: 'x-device-id', required: false, schema: { type: 'string' }, description: 'Unique device identifier' },
  { in: 'header', name: 'x-device-type', required: false, schema: { type: 'string', enum: ['android', 'ios'] } },
  { in: 'header', name: 'x-device-model', required: false, schema: { type: 'string' } },
  { in: 'header', name: 'x-os-version', required: false, schema: { type: 'string' } },
  { in: 'header', name: 'x-app-version', required: false, schema: { type: 'string' } },
] as any;

export { DEVICE_HEADER_PARAMS, OPTIONAL_DEVICE_HEADER_PARAMS };

// ---------------------------------------------------------------------------
// Internal API DTOs
// ---------------------------------------------------------------------------

export class UserDetailsResponse {
  @IsString()
  userId!: string;

  @IsString()
  mobileNumber!: string;

  @IsString()
  @IsOptional()
  name?: string | null;

  @IsString()
  @IsOptional()
  email?: string | null;

  @IsString()
  @IsOptional()
  UCC?: string | null;

  @IsString()
  @IsOptional()
  pan?: string | null;
}
