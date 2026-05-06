/**
 * Authentication & Authorization Types
 */

export interface LoginCredentials {
  phone: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  message: string;
}

export interface OTPVerificationRequest {
  otp: string;
}

export interface EmailRequest {
  email: string;
}

export interface EmailVerificationRequest {
  email: string;
  otp: string;
}
