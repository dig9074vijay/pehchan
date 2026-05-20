import { ApplicationService } from '../services/ApplicationService';
import { AuthServiceClient } from '../client/AuthServiceClient';
import { Get, JsonController, HeaderParam } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Inject, Service } from 'typedi';
import { getStepUiConfig } from '../utils/stepUiConfig';
import { SimpleResponse } from '../dto/common.dto';
import { ONBOARDING_STEP } from '../constants/AppConstants';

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
      // Decode the id-token injected by the auth middleware to extract userId
      const tokenPayload = this.authServiceClient.decodeIdToken(idToken);
      console.log(tokenPayload);
      if (!tokenPayload) {
        return { success: false, message: 'Invalid or malformed id-token' };
      }

      // Call auth service to get the user's phone number
      const phone = await this.authServiceClient.getUserPhone(idToken);
      if (!phone) {
        return { success: false, message: 'Could not resolve phone number from auth service' };
      }

      const { application, isNew } = await this.applicationService.getOrCreateApplicationByUserId(tokenPayload.userId, phone);
      const nextStep = application.nextStep ?? application.currentStep;
      const stepConfig = getStepUiConfig(nextStep);

      let data: typeof stepConfig;
      if (nextStep === ONBOARDING_STEP.PAN_VERIFICATION && stepConfig) {
        if (application.pan) {
          // PAN was prefetched — send both screens
          data = stepConfig;
        } else {
          // No prefetched PAN — send only the manual entry screen
          data = { manualPanEntry: stepConfig.manualPanEntry };
        }
      } else {
        data = stepConfig;
      }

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
