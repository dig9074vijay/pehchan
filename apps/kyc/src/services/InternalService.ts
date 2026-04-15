import { Inject, Service } from 'typedi';
import { ApplicationService } from './ApplicationService';

@Service()
export class InternalService {
  @Inject()
  private applicationService!: ApplicationService;

  async getUserKYCStatus(query: { pan?: string; mobile?: string }): Promise<any> {
    try {
      let application;

      if (query.pan) {
        application = await this.applicationService.findByPAN(query.pan);
      } else if (query.mobile) {
        application = await this.applicationService.findByMobile(query.mobile);
      }

      if (!application) {
        return {
          success: false,
          message: 'User not found',
          data: {
            kycComplete: false,
            canTrade: false,
          },
        };
      }

      const kycComplete = application.isApplicationCompleted && application.eSignatureCompleted;
      const canTrade = kycComplete && application.verifiedAt;

      return {
        success: true,
        message: 'KYC status fetched',
        data: {
          kycComplete,
          status: application.currentStep,
          segments: application.segments || [],
          ucc: application.ucc,
          dpId: application.dpId,
          canTrade,
          verifiedAt: application.verifiedAt,
          pan: application.pan,
          mobile: application.phone,
          email: application.email,
        },
      };
    } catch (error) {
      console.error('[InternalService] Get user KYC status error:', error);
      return { success: false, message: 'Failed to fetch KYC status' };
    }
  }
}
