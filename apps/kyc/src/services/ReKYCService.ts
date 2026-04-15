import { Inject, Service } from 'typedi';
import { ApplicationService } from './ApplicationService';
import { StorageClient } from '../client/StorageClient';
import { NotificationClient } from '../client/NotificationClient';

@Service()
export class ReKYCService {
  @Inject()
  private applicationService!: ApplicationService;

  @Inject()
  private storageClient!: StorageClient;

  @Inject()
  private notificationClient!: NotificationClient;

  async incomeDeclaration(applicationId: string, body: any): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);

      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      let documentUrl = null;

      if (body.incomeChanged && body.document) {
        // Upload new income proof document
        const documentPath = `income-proof-rekyc/${applicationId}/${Date.now()}-${body.documentType}.pdf`;
        documentUrl = await this.storageClient.uploadDocument(documentPath, body.document);
      }

      // Update application with new income
      await this.applicationService.updateApplication(applicationId, {
        income: body.currentIncome,
        incomeProofReKYCDate: new Date(),
        incomeProofReKYCDocument: documentUrl || undefined,
      });

      await this.notificationClient.sendNotification(
        applicationId,
        'Income declaration updated successfully. Thank you for completing your annual Re-KYC.'
      );

      return {
        success: true,
        message: 'Income declaration submitted successfully',
        data: {
          income: body.currentIncome,
          documentUrl,
          declaredAt: new Date(),
        },
      };
    } catch (error) {
      console.error('[ReKYCService] Income declaration error:', error);
      return { success: false, message: 'Failed to submit income declaration' };
    }
  }

  async incomeNoChange(applicationId: string, body: any): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);

      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      if (!body.noChangeConsent) {
        return { success: false, message: 'Consent is required' };
      }

      // Record no-change consent
      await this.applicationService.updateApplication(applicationId, {
        incomeProofReKYCDate: new Date(),
        incomeNoChangeConsent: true,
        income: body.currentIncome,
      });

      await this.notificationClient.sendNotification(
        applicationId,
        'We have recorded your consent that income has not changed. Thank you for completing your annual Re-KYC.'
      );

      return {
        success: true,
        message: 'No-change consent recorded successfully',
        data: {
          income: body.currentIncome,
          consentDate: new Date(),
        },
      };
    } catch (error) {
      console.error('[ReKYCService] Income no change error:', error);
      return { success: false, message: 'Failed to record no-change consent' };
    }
  }
}
