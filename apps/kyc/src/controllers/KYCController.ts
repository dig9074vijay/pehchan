import { KYCService } from '../services/KYCService';
import { ApplicationService } from '../services/ApplicationService';
import { Get, JsonController, Post, Body, HttpCode, UseBefore, HeaderParam } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Inject, Service } from 'typedi';
import { RateLimitError } from '../classes/RateLimitError';
import { AuthMiddleware } from '../middlewares/AuthMiddleware';
import { CurrentUser, UserPayload } from '../decorators/CurrentUser';
import { getStepUiConfig } from '../utils/stepUiConfig';
import {
  LoginCredentials,
  OTPVerificationRequest,
  LoginResponse,
  OTPVerifiedResponse,
  SimpleResponse,
  ErrorResponse,
} from '../dto/common.dto';

@Service()
@JsonController()
export class KYCController {
  @Inject()
  private kycService!: KYCService;

  @Inject()
  private applicationService!: ApplicationService;

  @Get('/health')
  @OpenAPI({
    summary: 'Health check',
    description: 'Check if the KYC service is healthy and running',
    tags: ['Utilities'],
    security: [],
  })
  @ResponseSchema(SimpleResponse, { description: 'Service is healthy' })
  public async healthCheck(): Promise<any> {
    return {
      success: true,
      message: 'KYC service is healthy',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('/ping')
  @OpenAPI({
    summary: 'Ping service',
    description: 'Check if the service is responding',
    tags: ['Utilities'],
    security: [],
  })
  @ResponseSchema(SimpleResponse, { description: 'Service is alive' })
  public async ping(): Promise<any> {
    return {
      success: true,
      message: 'KYC service is alive',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('/login')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Login with mobile number',
    description: 'Initiate login by sending OTP to the provided mobile number',
    tags: ['Authentication'],
    security: [],
  })
  @ResponseSchema(LoginResponse, {
    description: 'OTP sent successfully',
  })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid mobile number' })
  @ResponseSchema(ErrorResponse, { statusCode: 429, description: 'Rate limit exceeded' })
  public async login(@Body() credentials: LoginCredentials): Promise<LoginResponse | ErrorResponse> {
    try {
      const result = await this.kycService.login(credentials);

      // Check if the error message indicates rate limiting
      if (!result.success && result.message === 'otp rate limit exceeded') {
        // This will be caught and handled as 429
        throw new RateLimitError(result.message, Date.now() + 300000);
      }

      return result;
    } catch (error) {
      if (error instanceof RateLimitError) {
        // Re-throw to be handled by error handler
        throw error;
      }
      throw error;
    }
  }

  @Post('/resend-mobile-otp')
  @HttpCode(200)
  @UseBefore(AuthMiddleware)
  @OpenAPI({
    summary: 'Resend mobile OTP',
    description: 'Resend OTP to the authenticated user mobile number',
    tags: ['Authentication'],
    security: [{ BearerAuth: [] }],
  })
  @ResponseSchema(LoginResponse, { description: 'OTP resent successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 429, description: 'Rate limit exceeded' })
  public async resendMobileOTP(@CurrentUser() user: UserPayload): Promise<LoginResponse | ErrorResponse> {
    try {
      const result = await this.kycService.resendMobileOTP(user.mobile!);

      // Check if the error message indicates rate limiting
      if (!result.success && result.message === 'otp rate limit exceeded') {
        throw new RateLimitError(result.message, Date.now() + 300000);
      }

      return result;
    } catch (error) {
      if (error instanceof RateLimitError) {
        throw error;
      }
      throw error;
    }
  }

  @Post('/verify/mobile-otp')
  @HttpCode(200)
  @UseBefore(AuthMiddleware)
  @OpenAPI({
    summary: 'Verify mobile OTP',
    description: 'Verify the OTP sent to mobile and get JWT token',
    tags: ['Authentication'],
    security: [{ BearerAuth: [] }],
  })
  @ResponseSchema(OTPVerifiedResponse, {
    description: 'OTP verified successfully',
  })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid OTP' })
  public async verifyMobileOTP(@Body() body: OTPVerificationRequest): Promise<OTPVerifiedResponse | ErrorResponse> {
    try {
      const result = await this.kycService.verifyMobileOTP(body.phone, body.otp);

      return result;
    } catch (error) {
      throw error;
    }
  }

  @Post('/users/kyc-status')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Get or create application',
    description:
      'Returns existing application for the phone number decoded from the base64 id-token header, or creates a new one if none exists',
    tags: ['Application'],
    security: [],
  })
  public async getOrCreateApplication(@HeaderParam('id-token') idToken: string): Promise<any> {
    try {
      if (!idToken) {
        return { success: false, message: 'id-token header is required' };
      }

      let phone: string;
      try {
        phone = Buffer.from(idToken, 'base64').toString('utf-8').trim();
      } catch {
        return { success: false, message: 'Invalid id-token: could not decode' };
      }

      if (!phone) {
        return { success: false, message: 'id-token decoded to an empty value' };
      }

      const application = await this.applicationService.getOrCreateApplication(phone);
      const nextStep = application.nextStep ?? application.currentStep;
      const data = getStepUiConfig(nextStep);
      return { success: true, user: application, data };
    } catch (error) {
      throw error;
    }
  }
}
