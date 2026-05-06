import JWTUtils from '../../../../packages/jwt-utils/dist/index';
import { Inject, Service } from 'typedi';
import { RateLimitError } from '../classes/RateLimitError';
import { ApplicationService } from './ApplicationService';
import { redisClientManager } from '../utils/RedisClientManager';
import { LOGIN_FLOW, ONBOARDING_STEP, OTP_CHANNELS, SIGNUP_FLOW } from '../constants/AppConstants';
import { OTPClient } from '../client/OTPClient';
import { LoginCredentials, LoginResponse } from '../types';
import { ErrorResponse, OTPVerifiedResponse } from '../dto/common.dto';

@Service()
export class KYCService {
  @Inject()
  private applicationService!: ApplicationService;

  private get redis() {
    return redisClientManager;
  }

  @Inject()
  private otpClient!: OTPClient;

  async login(credentials: LoginCredentials): Promise<LoginResponse | ErrorResponse> {
    try {
      const { phone } = credentials;

      // Validate input
      if (!phone) {
        return {
          success: false,
          message: 'Mobile number is required',
        };
      }

      const mobile = phone.trim();

      let shouldCreateNewApplication = false;

      const application = await this.applicationService.getApplicationByPhone(mobile);

      if (!application) {
        console.log('No application found for mobile:', mobile);
        shouldCreateNewApplication = true;
      }

      if (shouldCreateNewApplication) {
        const flowContext = { flow: SIGNUP_FLOW };
        await this.redis.setWithExpiry(`flow_context:${mobile}`, JSON.stringify(flowContext), 300); // Store flow context for 5 minutes
      } else {
        const id = application!.id;
        const flowContext = { id, flow: LOGIN_FLOW };
        await this.redis.setWithExpiry(`flow_context:${mobile}`, JSON.stringify(flowContext), 300); // Store flow context for 5 minutes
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
      await this.redis.setWithExpiry(`otp_request:${mobile}`, otpResult.requestId, 300);

      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
      const token = jwtUtils.generateToken({ mobile }, { expiresIn: '5m' }); // Generate a temporary token for OTP verification
      return {
        success: true,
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
  async resendMobileOTP(mobile: string): Promise<LoginResponse | ErrorResponse> {
    try {
      const otpResult = await this.otpClient.sendOTP(mobile, OTP_CHANNELS.SMS);

      if (!otpResult.success) {
        return {
          success: false,
          message: 'Failed to send OTP',
        };
      }

      // Store new OTP requestId mapped to mobile for verification
      await this.redis.setWithExpiry(`otp_request:${mobile}`, otpResult.requestId, 300);

      // Generate a new token with updated timestamp
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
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
  async verifyMobileOTP(mobile: string, otp: string): Promise<OTPVerifiedResponse | ErrorResponse> {
    try {
      const requestId = await this.redis.get(`otp_request:${mobile}`);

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
          ...(verifyResult.attemptsRemaining !== undefined && {
            attemptsRemaining: verifyResult.attemptsRemaining,
          }),
        };
      }

      // Get flow context from Redis
      const flowContextStr = await this.redis.get(`flow_context:${mobile}`);

      if (!flowContextStr) {
        return {
          success: false,
          message: 'Session expired. Please login again.',
        };
      }

      const flowContext = JSON.parse(flowContextStr);
      const { flow } = flowContext;

      let application;

      if (flow === SIGNUP_FLOW) {
        // Create new application with mobile already verified
        // Database will auto-generate UUID for id
        application = await this.applicationService.createApplication({
          phone: mobile,
          currentStep: ONBOARDING_STEP.MOBILE_VERIFICATION,
          nextStep: ONBOARDING_STEP.EMAIL_VERIFICATION,
        });
      } else {
        // Get existing application by phone
        application = await this.applicationService.getApplicationByPhone(mobile);

        if (!application) {
          return {
            success: false,
            message: 'Application not found. Please sign up.',
          };
        }
      }

      // Generate full session token (7 days)
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
      const sessionToken = jwtUtils.generateToken(
        {
          applicationId: application.id,
          mobile: application.phone,
        },
        { expiresIn: '7d' }
      );

      // Store application in cache
      await this.redis.setWithExpiry(`application:${application.id}`, JSON.stringify(application), 604800); // 7 days

      // Update application step if current step is MOBILE_VERIFICATION
      if (application.currentStep === ONBOARDING_STEP.MOBILE_VERIFICATION) {
        const updatedApplication = await this.applicationService.updateApplication(application.id, {
          nextStep: ONBOARDING_STEP.EMAIL_VERIFICATION,
        });
        if (updatedApplication) {
          application = updatedApplication;
        }
      }

      // Clean up temporary data
      await this.redis.del(`otp_request:${mobile}`);
      await this.redis.del(`flow_context:${mobile}`);

      return {
        success: true,
        message: 'OTP verified successfully',
        token: sessionToken,
        user: {
          id: application.id,
          phone: application.phone,
          email: application.email,
          currentStep: application.currentStep,
          nextStep: application.nextStep,
          isApplicationCompleted: application.isApplicationCompleted,
        },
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
