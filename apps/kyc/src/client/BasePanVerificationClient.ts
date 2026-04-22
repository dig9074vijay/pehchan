import { IPanVerificationClient } from '../interfaces/PanVerificationClient';
import {
  ConsentType,
  VerificationStatus,
  AadhaarSeedingStatus,
  PanStatus,
  PanVerificationResponseCode,
} from '../enums/PanVerificationEnums';

interface ProviderConfig {
  name: string;
  apiUrl: string;
  headers: Record<string, string>;
  txnIdPrefix: string;
  logPrefix: string;
}

/**
 * Base PAN Verification Client
 * Common implementation shared by all provider-specific clients
 */
export abstract class BasePanVerificationClient implements IPanVerificationClient {
  protected abstract config: ProviderConfig;

  async verifyPAN(
    pan: string,
    referenceId: string,
    consent: ConsentType,
    _purpose: string
  ): Promise<{
    success: boolean;
    transactionId?: string;
    status?: string;
    data?: {
      pan: string;
      name: string;
      nameOnCard?: string;
      firstName?: string;
      middleName?: string;
      lastName?: string;
      title?: string;
      lastUpdated?: string;
      panStatus?: string;
      aadhaarSeedingStatus?: string;
      aadhaarSeedingStatusDesc?: string;
    };
    message?: string;
    responseCode?: string;
  }> {
    console.log(`[${this.config.logPrefix}] Verifying PAN:`, pan, 'Reference:', referenceId);

    if (consent !== ConsentType.YES) {
      return {
        success: false,
        message: 'User consent is required for PAN verification',
        responseCode: PanVerificationResponseCode.CONSENT_REQUIRED,
      };
    }

    // TODO: Replace with actual API call based on provider
    // const payload = this.buildVerificationPayload(pan, referenceId, consent, _purpose);
    // const response = await axios.post(
    //   this.getVerificationEndpoint(),
    //   payload,
    //   { headers: this.config.headers }
    // );
    // return this.parseProviderResponse(response);

    // Mock response for development
    return {
      success: true,
      transactionId: `${this.config.txnIdPrefix}_${Date.now()}`,
      status: VerificationStatus.SUCCESS,
      data: {
        pan: pan,
        name: 'JOHN DOE',
        nameOnCard: 'JOHN DOE',
        firstName: 'JOHN',
        middleName: '',
        lastName: 'DOE',
        title: 'Shri',
        lastUpdated: new Date().toISOString(),
        panStatus: PanStatus.VALID,
        aadhaarSeedingStatus: AadhaarSeedingStatus.YES,
        aadhaarSeedingStatusDesc: 'Aadhaar is linked with PAN',
      },
      message: `PAN verified successfully via ${this.config.name}`,
      responseCode: this.getSuccessCode(),
    };
  }

  async getVerificationStatus(referenceId: string): Promise<{
    success: boolean;
    status: string;
    data?: any;
  }> {
    console.log(`[${this.config.logPrefix}] Getting status for reference:`, referenceId);

    // TODO: Replace with actual API call
    // const response = await axios.get(
    //   this.getStatusEndpoint(referenceId),
    //   { headers: this.config.headers }
    // );
    // return this.parseStatusResponse(response);

    return {
      success: true,
      status: VerificationStatus.COMPLETED,
      data: {
        referenceId,
        verifiedAt: new Date().toISOString(),
      },
    };
  }

  // Protected method that can be overridden by subclasses if needed
  protected getSuccessCode(): string {
    return PanVerificationResponseCode.SUCCESS;
  }

  // Private helper methods for provider-specific implementations
  // (to be implemented when actual API integration is done)

  // protected buildVerificationPayload(pan: string, referenceId: string, consent: string, purpose: string): any {
  //   // Override in subclass if needed
  //   return { pan, referenceId, consent, purpose };
  // }

  // protected getVerificationEndpoint(): string {
  //   // Override in subclass if needed
  //   return `${this.config.apiUrl}/pan/verify`;
  // }

  // protected getStatusEndpoint(referenceId: string): string {
  //   return `${this.config.apiUrl}/status/${referenceId}`;
  // }

  // protected parseProviderResponse(response: any): any {
  //   // Provider-specific response parsing logic
  //   return response.data;
  // }

  // protected parseStatusResponse(response: any): any {
  //   // Provider-specific status response parsing
  //   return response.data;
  // }
}
