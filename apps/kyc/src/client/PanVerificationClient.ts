import { Service } from 'typedi';
import { IPanVerificationClient } from '../interfaces/PanVerificationClient';
import { PanVerificationClientFactory } from './PanVerificationClientFactory';
import { ConsentType, VerificationStatus } from '../enums/PanVerificationEnums';

/**
 * PAN Verification Client (Main Entry Point)
 *
 * This is a facade that delegates to the configured provider client.
 * To switch providers, change PROVIDER in config/panVerificationConfig.ts:
 *
 * PROVIDER: 'decentro'  // Use Decentro API
 * PROVIDER: 'protean'   // Use Protean API
 * PROVIDER: 'setu'      // Use Setu API
 *
 * Each provider has its own class that extends BasePanVerificationClient.
 */
@Service()
export class PanVerificationClient implements IPanVerificationClient {
  private client: IPanVerificationClient;

  constructor() {
    // Get the configured client from factory
    this.client = PanVerificationClientFactory.getClient();
    console.log(`[PanVerificationClient] Initialized with provider: ${PanVerificationClientFactory.getProviderName()}`);
  }

  /**
   * Verify PAN - delegates to the configured provider
   */
  async verifyPAN(
    pan: string,
    referenceId: string,
    consent: ConsentType,
    purpose: string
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
    return this.client.verifyPAN(pan, referenceId, consent, purpose);
  }

  /**
   * Get verification status - delegates to the configured provider
   */
  async getVerificationStatus(referenceId: string): Promise<{
    success: boolean;
    status: string;
    data?: any;
  }> {
    if (this.client.getVerificationStatus) {
      return this.client.getVerificationStatus(referenceId);
    }

    return {
      success: false,
      status: VerificationStatus.NOT_SUPPORTED,
    };
  }
}
