// ─── Enums ───────────────────────────────────────────────────────────────────

export enum NotificationChannel {
  SMS = 'SMS',
  EMAIL = 'EMAIL',
}

// ─── Request payloads ────────────────────────────────────────────────────────

export interface SendOtpPayload {
  namespace: string;
  id: string;
  to: string;
  channel: NotificationChannel;
  template: string;
  templateVars: Record<string, string>;
}

export interface VerifyOtpPayload {
  namespace: string;
  id: string;
  otp: string;
}

// ─── API response shapes ─────────────────────────────────────────────────────

export interface SendOtpApiResponse {
  statusCode: number;
  message: string;
  data: { otpId: string };
  httpCode: number;
}

export interface VerifyOtpApiResponse {
  statusCode: number;
  message: string;
  data: {
    valid: boolean;
    metadata: OtpMetadata;
  };
  httpCode: number;
}

export interface OtpMetadata {
  channel: string;
  to: string;
  namespace: string;
  id: string;
  sentAt: string;
}

export interface NotificationErrorApiResponse {
  message?: string;
}

// ─── Service result shapes ───────────────────────────────────────────────────

export enum NotificationErrorType {
  INVALID_TOKEN = 'INVALID_TOKEN',
  INVALID_OTP = 'INVALID_OTP',
  EXPIRED_OTP = 'EXPIRED_OTP',
  MAX_ATTEMPTS_EXCEEDED = 'MAX_ATTEMPTS_EXCEEDED',
  SERVICE_ERROR = 'SERVICE_ERROR',
}

export interface SendOtpResult {
  success: boolean;
  otpId?: string;
  message?: string;
  errorType?: NotificationErrorType;
}

export interface VerifyOtpResult {
  success: boolean;
  valid?: boolean;
  metadata?: OtpMetadata;
  message?: string;
  errorType?: NotificationErrorType;
}
