import { KYCService } from '../services/KYCService';
import { Get, JsonController, Post, Body, HttpCode, UseBefore } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import { RateLimitError } from '../classes/RateLimitError';
import { AuthMiddleware } from '../middlewares/AuthMiddleware';
import { CurrentUser, UserPayload } from '../decorators/CurrentUser';
import { LoginCredentials, OTPVerificationRequest } from '../types';

@Service()
@JsonController()
export class KYCController {
  @Inject()
  private kycService!: KYCService;

  @Get('/health')
  public async healthCheck(): Promise<any> {
    return {
      success: true,
      message: 'KYC service is healthy',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('/ping')
  public async ping(): Promise<any> {
    return {
      success: true,
      message: 'KYC service is alive',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('/login')
  @HttpCode(200)
  public async login(@Body() credentials: LoginCredentials): Promise<any> {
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
  public async resendMobileOTP(@CurrentUser() user: UserPayload): Promise<any> {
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
  public async verifyMobileOTP(@CurrentUser() user: UserPayload, @Body() body: OTPVerificationRequest): Promise<any> {
    try {
      const result = await this.kycService.verifyMobileOTP(user.mobile!, body.otp);

      return result;
    } catch (error) {
      throw error;
    }
  }
}
