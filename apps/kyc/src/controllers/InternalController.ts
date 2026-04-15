import { Get, JsonController, QueryParam, HttpCode } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import { InternalService } from '../services/InternalService';

@Service()
@JsonController('/onboarding/internal')
export class InternalController {
  @Inject()
  private internalService!: InternalService;

  /**
   * GET /onboarding/internal/user-kyc-status
   * Internal service KYC status check
   */
  @Get('/user-kyc-status')
  @HttpCode(200)
  public async getUserKYCStatus(@QueryParam('pan') pan?: string, @QueryParam('mobile') mobile?: string): Promise<any> {
    if (!pan && !mobile) {
      throw new Error('Either pan or mobile is required');
    }

    return await this.internalService.getUserKYCStatus({ pan, mobile });
  }
}
