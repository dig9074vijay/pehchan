import { Get, JsonController, Post, Body, QueryParam, Param, HttpCode } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import { UtilityService } from '../services/UtilityService';

@Service()
@JsonController('/onboarding/utils')
export class UtilityController {
  @Inject()
  private utilityService!: UtilityService;

  /**
   * GET /onboarding/utils/bank
   * Search banks by name
   */
  @Get('/bank')
  @HttpCode(200)
  public async searchBanks(@QueryParam('query') query: string): Promise<any> {
    return await this.utilityService.searchBanks(query);
  }

  /**
   * GET /onboarding/utils/bank/details/:code
   * Get all branches for a bank code
   */
  @Get('/bank/details/:code')
  @HttpCode(200)
  public async getBankBranches(@Param('code') code: string): Promise<any> {
    return await this.utilityService.getBankBranches(code);
  }

  /**
   * POST /onboarding/utils/verify-ifsc
   * Verify IFSC code and get bank details
   */
  @Post('/verify-ifsc')
  @HttpCode(200)
  public async verifyIFSC(@Body() body: { ifsc: string }): Promise<any> {
    return await this.utilityService.verifyIFSC(body.ifsc);
  }

  /**
   * GET /onboarding/utils/pincode/:pincode
   * Get location details from pincode
   */
  @Get('/pincode/:pincode')
  @HttpCode(200)
  public async getPincodeDetails(@Param('pincode') pincode: string): Promise<any> {
    return await this.utilityService.getPincodeDetails(pincode);
  }
}
