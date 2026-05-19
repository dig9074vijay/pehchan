import { ApplicationService } from '../services/ApplicationService';
import { AuthServiceClient } from '../client/AuthServiceClient';
import { Get, JsonController, HeaderParam } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Inject, Service } from 'typedi';
import { getStepUiConfig } from '../utils/stepUiConfig';
import { SimpleResponse } from '../dto/common.dto';

@Service()
@JsonController()
export class KYCController {
  @Inject()
  private applicationService!: ApplicationService;

  @Inject()
  private authServiceClient!: AuthServiceClient;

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

  @Get('/users/kyc-status')
  @OpenAPI({
    summary: 'Get or create application',
    description:
      'Resolves the id-token via the auth service to obtain the phone number, then returns the existing application or creates a new one with email-verification as the first step',
    tags: ['Application'],
    security: [],
  })
  public async getOrCreateApplication(@HeaderParam('id-token') idToken: string): Promise<any> {
    try {
      if (!idToken) {
        return { success: false, message: 'id-token header is required' };
      }

      // Resolve phone number from id-token via the auth service
      const userInfo = await this.authServiceClient.getUserByIdToken(idToken);
      if (!userInfo) {
        return { success: false, message: 'Invalid or expired id-token' };
      }

      const { application, isNew } = await this.applicationService.getOrCreateApplication('9455017625');
      const nextStep = application.nextStep ?? application.currentStep;
      const data = getStepUiConfig(nextStep);

      return {
        success: true,
        isNew,
        user: application,
        data,
      };
    } catch (error) {
      throw error;
    }
  }
}
