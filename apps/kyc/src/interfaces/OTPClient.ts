export interface IOTPClient {
  /**
   * Send OTP to the specified recipient
   * @param recipient - Phone number or email address
   * @param channel - Delivery channel (sms, email, whatsapp)
   * @returns Object containing OTP request ID and expiry time
   */
  sendOTP(
    recipient: string,
    channel: 'sms' | 'email' | 'whatsapp'
  ): Promise<{
    requestId: string;
    expiresAt: Date;
    success: boolean;
    message: string;
  }>;

  /**
   * Verify OTP for a given request
   * @param requestId - OTP request identifier
   * @param otp - OTP code to verify
   * @returns Verification result
   */
  verifyOTP(
    requestId: string,
    otp: string
  ): Promise<{
    verified: boolean;
    message: string;
    attemptsRemaining?: number;
  }>;

  /**
   * Resend OTP to the same recipient
   * @param requestId - Original OTP request identifier
   * @returns New OTP request details
   */
  resendOTP(requestId: string): Promise<{
    requestId: string;
    expiresAt: Date;
    success: boolean;
    message: string;
  }>;

  /**
   * Get OTP request status
   * @param requestId - OTP request identifier
   * @returns Current status of the OTP request
   */
  getOTPStatus(requestId: string): Promise<{
    status: 'pending' | 'verified' | 'expired' | 'blocked';
    attemptsRemaining: number;
    expiresAt: Date;
  }>;
}
