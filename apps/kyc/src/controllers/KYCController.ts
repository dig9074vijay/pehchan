import { KYCService } from '../services/KYCService';
import { Get, JsonController, Post, Body, HeaderParam, HttpCode } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import { RateLimitError } from '../classes/RateLimitError';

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

  @Post('/login')
  @HttpCode(200)
  public async login(@Body() credentials: { mobile: string }): Promise<any> {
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

  @Post('/verify-otp')
  public async verifyOTP(@Body() verification: { userId: string; otp: string }): Promise<any> {
    return await this.kycService.verifyOTP(verification);
  }

  @Post('/resend-otp')
  @HttpCode(200)
  public async resendOTP(@Body() body: { userId: string; mobile: string }): Promise<any> {
    try {
      const result = await this.kycService.resendOTP(body.userId, body.mobile);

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

  @Post('/logout')
  public async logout(@HeaderParam('authorization') token: string): Promise<any> {
    // Extract token from "Bearer <token>" format
    const authToken = token?.replace('Bearer ', '') || '';
    return await this.kycService.logout(authToken);
  }

  @Get('/validate-token')
  public async validateToken(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    return await this.kycService.validateToken(authToken);
  }
}
