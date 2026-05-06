import { OnboardingService } from '../services/OnboardingService';
import { Get, JsonController, Post, Body, HttpCode, Param } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Inject, Service } from 'typedi';
import { DataResponse, SimpleResponse, ErrorResponse } from '../dto/common.dto';

@Service()
@JsonController('/user')
export class OnboardingPublicController {
  @Inject()
  private onboardingService!: OnboardingService;

  @Get('/application/:applicationId')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Get application status',
    description: 'Retrieve current status and progress of a KYC application (public endpoint)',
    tags: ['User Onboarding'],
    security: [],
    parameters: [
      {
        in: 'path',
        name: 'applicationId',
        required: true,
        schema: { type: 'string' },
        description: 'Unique application identifier',
      },
    ],
  })
  @ResponseSchema(DataResponse, { description: 'Application status retrieved successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 404, description: 'Application not found' })
  public async getApplicationStatus(@Param('applicationId') applicationId: string): Promise<any> {
    return await this.onboardingService.getApplicationStatus(applicationId);
  }

  @Post('/setu-callback')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Setu webhook callback',
    description: 'Webhook endpoint for Setu account aggregator callbacks',
    tags: ['Webhooks'],
    security: [],
  })
  @ResponseSchema(SimpleResponse, { description: 'Webhook processed successfully' })
  public async setuCallback(@Body() body: any): Promise<any> {
    return await this.onboardingService.handleSetuCallback(body);
  }

  @Post('/setu-rpd-callback')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Setu RPD webhook callback',
    description: 'Webhook endpoint for Setu RPD (Rapid Penny Drop) callbacks',
    tags: ['Webhooks'],
    security: [],
  })
  @ResponseSchema(SimpleResponse, { description: 'Webhook processed successfully' })
  public async setuRPDCallback(@Body() body: any): Promise<any> {
    return await this.onboardingService.handleSetuRPDCallback(body);
  }
}
