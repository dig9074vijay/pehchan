import { Post, JsonController, Body, HeaderParam, HttpCode, UploadedFile } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import { ReKYCService } from '../services/ReKYCService';
import JWTUtils from '../../../../packages/jwt-utils/dist/index';

@Service()
@JsonController('/onboarding/rekyc')
export class ReKYCController {
  @Inject()
  private rekycService!: ReKYCService;

  private extractApplicationId(token: string): string {
    const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
    const payload = jwtUtils.verifyToken(token);
    return payload.applicationId;
  }

  /**
   * POST /onboarding/rekyc/income-declaration
   * Annual income re-declaration
   */
  @Post('/income-declaration')
  @HttpCode(200)
  public async incomeDeclaration(
    @HeaderParam('authorization') token: string,
    @Body() body: { currentIncome: string; incomeChanged: boolean; documentType?: string },
    @UploadedFile('document') file?: any
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.rekycService.incomeDeclaration(applicationId, {
      ...body,
      document: file?.buffer,
    });
  }

  /**
   * POST /onboarding/rekyc/income-no-change
   * Consent that income hasn't changed
   */
  @Post('/income-no-change')
  @HttpCode(200)
  public async incomeNoChange(
    @HeaderParam('authorization') token: string,
    @Body() body: { noChangeConsent: boolean; currentIncome: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.rekycService.incomeNoChange(applicationId, body);
  }
}
