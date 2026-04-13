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

  @Post('/resend-mobile-otp')
  @HttpCode(200)
  public async resendMobileOTP(@HeaderParam('authorization') token: string): Promise<any> {
    try {
      // Extract token from "Bearer <token>" format
      const authToken = token?.replace('Bearer ', '') || '';
      const result = await this.kycService.resendMobileOTP(authToken);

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
  public async verifyMobileOTP(@HeaderParam('authorization') token: string, @Body() body: { otp: string }): Promise<any> {
    try {
      // Extract token from "Bearer <token>" format
      const authToken = token?.replace('Bearer ', '') || '';
      const result = await this.kycService.verifyMobileOTP(authToken, body.otp);

      return result;
    } catch (error) {
      throw error;
    }
  }

  @Post('/add-email')
  @HttpCode(200)
  public async addEmail(@HeaderParam('authorization') token: string, @Body() body: { email: string }): Promise<any> {
    try {
      // Extract token from "Bearer <token>" format
      const authToken = token?.replace('Bearer ', '') || '';
      const result = await this.kycService.addEmail(authToken, body.email);

      return result;
    } catch (error) {
      throw error;
    }
  }

  @Post('/verify-email')
  @HttpCode(200)
  public async verifyEmailOTP(@HeaderParam('authorization') token: string, @Body() body: { email: string; otp: string }): Promise<any> {
    try {
      // Extract token from "Bearer <token>" format
      const authToken = token?.replace('Bearer ', '') || '';
      const result = await this.kycService.verifyEmailOTP(authToken, body.email, body.otp);

      return result;
    } catch (error) {
      throw error;
    }
  }

  @Post('/pan-number')
  @HttpCode(200)
  public async verifyPanNumber(
    @HeaderParam('authorization') token: string,
    @Body() body: { panNumber: string; dob: string; fullName?: string }
  ): Promise<any> {
    try {
      // Extract token from "Bearer <token>" format
      const authToken = token?.replace('Bearer ', '') || '';
      const result = await this.kycService.verifyPanNumber(authToken, body.panNumber, body.dob, body.fullName);

      return result;
    } catch (error) {
      throw error;
    }
  }

  @Post('/confirm-pan')
  @HttpCode(200)
  public async confirmPanDetails(@HeaderParam('authorization') token: string): Promise<any> {
    try {
      // Extract token from "Bearer <token>" format
      const authToken = token?.replace('Bearer ', '') || '';
      const result = await this.kycService.confirmPanDetails(authToken);

      return result;
    } catch (error) {
      throw error;
    }
  }

  @Post('/declaration')
  @HttpCode(200)
  public async updateDeclaration(
    @HeaderParam('authorization') token: string,
    @Body() body: { politicallyExposed: boolean; nri: boolean }
  ): Promise<any> {
    try {
      // Extract token from "Bearer <token>" format
      const authToken = token?.replace('Bearer ', '') || '';
      const result = await this.kycService.updateDeclaration(authToken, body);

      return result;
    } catch (error) {
      throw error;
    }
  }
}
