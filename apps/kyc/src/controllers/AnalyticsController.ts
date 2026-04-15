import { Get, JsonController, HeaderParam, QueryParam, HttpCode } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import { AnalyticsService } from '../services/AnalyticsService';
import JWTUtils from '../../../../packages/jwt-utils/dist/index';

@Service()
@JsonController('/onboarding/analytics')
export class AnalyticsController {
  @Inject()
  private analyticsService!: AnalyticsService;

  private extractEmployeeId(token: string): string {
    const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
    const payload = jwtUtils.verifyToken(token);
    return payload.employeeId;
  }

  /**
   * GET /onboarding/analytics/application-summary
   * Dashboard analytics and metrics
   */
  @Get('/application-summary')
  @HttpCode(200)
  public async getApplicationSummary(
    @HeaderParam('authorization') token: string,
    @QueryParam('startDate') startDate?: string,
    @QueryParam('endDate') endDate?: string
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);

    return await this.analyticsService.getApplicationSummary(employeeId, { startDate, endDate });
  }
}
