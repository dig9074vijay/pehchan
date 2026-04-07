import { Service } from 'typedi';
import { ulid } from 'ulid';
import { IOTPClient } from '../interfaces/OTPClient';
import { RedisService } from '../services/RedisService';

@Service()
export class OTPClient implements IOTPClient {
  private readonly OTP_EXPIRY_SECONDS = 300; // 5 minutes
  private readonly MAX_ATTEMPTS = 3;

  constructor(private redisService: RedisService) {}

  async sendOTP(
    recipient: string,
    channel: 'sms' | 'email' | 'whatsapp'
  ): Promise<{
    requestId: string;
    expiresAt: Date;
    success: boolean;
    message: string;
  }> {
    try {
      const requestId = ulid();
      const otp = this.generateOTP();
      const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_SECONDS * 1000);

      // Store OTP in Redis with TTL
      const otpKey = `otp:${requestId}`;
      const attemptsKey = `otp_attempts:${requestId}`;

      await this.redisService.setWithExpiry(otpKey, otp, this.OTP_EXPIRY_SECONDS);
      await this.redisService.setWithExpiry(attemptsKey, String(this.MAX_ATTEMPTS), this.OTP_EXPIRY_SECONDS);

      // TODO: Replace with actual OTP delivery service (Twilio, MSG91, AWS SNS, etc.)
      console.log(`[OTP Mock] Sending OTP ${otp} to ${recipient} via ${channel}`);
      console.log(`[OTP Mock] Request ID: ${requestId}`);

      return {
        requestId,
        expiresAt,
        success: true,
        message: `OTP sent successfully to ${this.maskRecipient(recipient)} via ${channel}`,
      };
    } catch (error) {
      console.error('Error sending OTP:', error);
      return {
        requestId: '',
        expiresAt: new Date(),
        success: false,
        message: 'Failed to send OTP',
      };
    }
  }

  async verifyOTP(
    requestId: string,
    otp: string
  ): Promise<{
    verified: boolean;
    message: string;
    attemptsRemaining?: number;
  }> {
    try {
      const otpKey = `otp:${requestId}`;
      const attemptsKey = `otp_attempts:${requestId}`;

      const storedOTP = await this.redisService.get(otpKey);
      const attemptsStr = await this.redisService.get(attemptsKey);

      if (!storedOTP) {
        return {
          verified: false,
          message: 'OTP expired or invalid',
        };
      }

      const attemptsRemaining = parseInt(attemptsStr || '0');

      if (attemptsRemaining <= 0) {
        return {
          verified: false,
          message: 'Maximum verification attempts exceeded',
          attemptsRemaining: 0,
        };
      }

      if (storedOTP === otp) {
        // OTP verified - clean up
        await this.redisService.del(otpKey);
        await this.redisService.del(attemptsKey);

        return {
          verified: true,
          message: 'OTP verified successfully',
        };
      }

      // Wrong OTP - decrement attempts
      const newAttempts = attemptsRemaining - 1;
      const ttl = await this.redisService.ttl(otpKey);
      await this.redisService.setWithExpiry(attemptsKey, String(newAttempts), ttl);

      return {
        verified: false,
        message: 'Invalid OTP',
        attemptsRemaining: newAttempts,
      };
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return {
        verified: false,
        message: 'Failed to verify OTP',
      };
    }
  }

  async resendOTP(_requestId: string): Promise<{
    requestId: string;
    expiresAt: Date;
    success: boolean;
    message: string;
  }> {
    // For resend, we need to know the original recipient
    // In production, you'd store recipient info with the requestId
    // For now, generate a new request
    return {
      requestId: '',
      expiresAt: new Date(),
      success: false,
      message: 'Please initiate a new OTP request',
    };
  }

  async getOTPStatus(requestId: string): Promise<{
    status: 'pending' | 'verified' | 'expired' | 'blocked';
    attemptsRemaining: number;
    expiresAt: Date;
  }> {
    try {
      const otpKey = `otp:${requestId}`;
      const attemptsKey = `otp_attempts:${requestId}`;

      const storedOTP = await this.redisService.get(otpKey);
      const attemptsStr = await this.redisService.get(attemptsKey);
      const ttl = await this.redisService.ttl(otpKey);

      if (!storedOTP) {
        return {
          status: 'expired',
          attemptsRemaining: 0,
          expiresAt: new Date(),
        };
      }

      const attemptsRemaining = parseInt(attemptsStr || '0');

      if (attemptsRemaining <= 0) {
        return {
          status: 'blocked',
          attemptsRemaining: 0,
          expiresAt: new Date(Date.now() + ttl * 1000),
        };
      }

      return {
        status: 'pending',
        attemptsRemaining,
        expiresAt: new Date(Date.now() + ttl * 1000),
      };
    } catch (error) {
      console.error('Error getting OTP status:', error);
      return {
        status: 'expired',
        attemptsRemaining: 0,
        expiresAt: new Date(),
      };
    }
  }

  private generateOTP(): string {
    // Generate 6-digit OTP
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private maskRecipient(recipient: string): string {
    if (recipient.includes('@')) {
      // Email masking
      const [local, domain] = recipient.split('@');
      return `${local.slice(0, 2)}***@${domain}`;
    }
    // Phone masking
    return `${recipient.slice(0, 3)}***${recipient.slice(-2)}`;
  }
}
