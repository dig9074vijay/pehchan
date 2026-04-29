import { OnboardingService } from '../services/OnboardingService';
import { Get, JsonController, Post, Body, HttpCode, Param } from 'routing-controllers';
import { Inject, Service } from 'typedi';

@Service()
@JsonController('/user')
export class OnboardingPublicController {
  @Inject()
  private onboardingService!: OnboardingService;

  /**
   * Public Application Status (No Auth Required)
   */
  @Get('/application/:applicationId')
  @HttpCode(200)
  public async getApplicationStatus(@Param('applicationId') applicationId: string): Promise<any> {
    return await this.onboardingService.getApplicationStatus(applicationId);
  }

  /**
   * Webhooks (No Auth Required)
   */
  @Post('/setu-callback')
  @HttpCode(200)
  public async setuCallback(@Body() body: any): Promise<any> {
    return await this.onboardingService.handleSetuCallback(body);
  }

  @Post('/setu-rpd-callback')
  @HttpCode(200)
  public async setuRPDCallback(@Body() body: any): Promise<any> {
    return await this.onboardingService.handleSetuRPDCallback(body);
  }
}
