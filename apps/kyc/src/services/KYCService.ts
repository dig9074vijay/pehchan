import JWTUtils from '../../../../packages/jwt-utils/dist/index';
import { Inject, Service } from 'typedi';
import { RateLimitError } from '../classes/RateLimitError';
import { ApplicationService } from './ApplicationService';
import { RedisService } from './RedisService';
import { generateRandomId } from '../utils/helpers';
import { LOGIN_FLOW, OTP_CHANNELS, SIGNUP_FLOW } from '../constants/AppConstants';
import { OTPClient } from '../client/OTPClient';

interface LoginCredentials {
  mobile?: string;
}

interface LoginResponse {
  success?: boolean;
  token?: string;
  userId?: string;
  message?: string;
  requiresOTP?: boolean;
}

@Service()
export class KYCService {
  @Inject()
  private applicationService!: ApplicationService;

  @Inject()
  private redisService!: RedisService;

  @Inject()
  private otpClient!: OTPClient;

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      const { mobile } = credentials;

      // Validate input
      if (!mobile) {
        return {
          success: false,
          message: 'Mobile number is required',
        };
      }

      let shouldCreateNewApplication = false;

      const application = await this.applicationService.getApplicationByPhone(mobile);

      if (!application) {
        console.log('No application found for mobile:', mobile);
        shouldCreateNewApplication = true;
      }

      if (shouldCreateNewApplication) {
        const id = generateRandomId();
        const flowContext = { id, flow: SIGNUP_FLOW };
        this.redisService.setWithExpiry(`flow_context:${mobile}`, JSON.stringify(flowContext), 300); // Store flow context for 5 minutes
      } else {
        const id = application!.id;
        const flowContext = { id, flow: LOGIN_FLOW };
        this.redisService.setWithExpiry(`flow_context:${mobile}`, JSON.stringify(flowContext), 300); // Store flow context for 5 minutes
      }

      // Send OTP to user's phone
      const otpResult = await this.otpClient.sendOTP(mobile, OTP_CHANNELS.SMS);

      if (!otpResult.success) {
        return {
          success: false,
          message: 'Failed to send OTP',
        };
      }

      // Store OTP requestId mapped to mobile for verification
      await this.redisService.setWithExpiry(`otp_request:${mobile}`, otpResult.requestId, 300);

      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
      const token = jwtUtils.generateToken({ mobile }, { expiresIn: '5m' }); // Generate a temporary token for OTP verification
      return {
        token,
        message: `OTP sent to ${mobile}`,
      };
    } catch (error) {
      console.error('Login error:', error);

      // Handle rate limit errors specifically
      if (error instanceof RateLimitError) {
        return {
          success: false,
          message: error.message,
        };
      }

      return {
        success: false,
        message: 'An error occurred during login',
      };
    }
  }
  async resendMobileOTP(token: string): Promise<{ success: boolean; message: string; token?: string }> {
    try {
      // Decode token to get mobile number
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let mobile: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        mobile = payload.mobile;

        if (!mobile) {
          return {
            success: false,
            message: 'Invalid token: mobile number not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }
      // Send new OTP
      const otpResult = await this.otpClient.sendOTP(mobile, OTP_CHANNELS.SMS);

      if (!otpResult.success) {
        return {
          success: false,
          message: 'Failed to send OTP',
        };
      }

      // Store new OTP requestId mapped to mobile for verification
      await this.redisService.setWithExpiry(`otp_request:${mobile}`, otpResult.requestId, 300);

      // Generate a new token with updated timestamp
      const newToken = jwtUtils.generateToken({ mobile }, { expiresIn: '5m' });

      return {
        success: true,
        message: `OTP resent successfully to ${mobile}`,
        token: newToken,
      };
    } catch (error) {
      console.error('Resend mobile OTP error:', error);

      // Handle rate limit errors specifically
      if (error instanceof RateLimitError) {
        return {
          success: false,
          message: error.message,
        };
      }

      return {
        success: false,
        message: 'Failed to resend OTP',
      };
    }
  }

  /**
   * Verify mobile OTP with authentication
   */
  async verifyMobileOTP(token: string, otp: string): Promise<{ success: boolean; message: string; token?: string; userId?: string }> {
    try {
      // Decode token to get mobile number
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let mobile: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        mobile = payload.mobile;

        if (!mobile) {
          return {
            success: false,
            message: 'Invalid token: mobile number not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }

      // Get OTP requestId from Redis
      const requestId = await this.redisService.get(`otp_request:${mobile}`);

      if (!requestId) {
        return {
          success: false,
          message: 'OTP session expired or not found',
        };
      }

      // Verify OTP using OTPClient
      const verifyResult = await this.otpClient.verifyOTP(requestId, otp);

      if (!verifyResult.verified) {
        return {
          success: false,
          message: verifyResult.message,
          ...(verifyResult.attemptsRemaining !== undefined && { attemptsRemaining: verifyResult.attemptsRemaining }),
        };
      }

      // OTP verified successfully - get or create application
      const flowContextStr = await this.redisService.get(`flow_context:${mobile}`);

      if (!flowContextStr) {
        return {
          success: false,
          message: 'Session expired. Please login again.',
        };
      }

      const flowContext = JSON.parse(flowContextStr);
      const { id, flow } = flowContext;

      let application;

      if (flow === SIGNUP_FLOW) {
        // Create new application
        application = await this.applicationService.createApplication({
          phone: mobile,
          currentStep: 'mobile_verification',
          nextStep: 'email_verification',
          id: id,
        });
      } else {
        // Get existing application
        application = await this.applicationService.getApplicationById(id);

        if (!application) {
          return {
            success: false,
            message: 'Application not found',
          };
        }
      }

      // Generate full session token (7 days)
      const sessionToken = jwtUtils.generateToken(
        {
          userId: application.id,
          mobile: application.phone,
        },
        { expiresIn: '7d' }
      );

      // Clean up temporary data
      await this.redisService.del(`otp_request:${mobile}`);
      await this.redisService.del(`flow_context:${mobile}`);

      return {
        success: true,
        message: 'OTP verified successfully',
        token: sessionToken,
        userId: application.id,
      };
    } catch (error) {
      console.error('Verify mobile OTP error:', error);

      return {
        success: false,
        message: 'Failed to verify OTP',
      };
    }
  }
}
