import { ConsentType } from '../enums/PanVerificationEnums';

/**
 * Interface for PAN Verification Client
 * Defines methods for PAN verification using third-party services
 */
export interface IPanVerificationClient {
  /**
   * Verify PAN card details
   * @param pan - PAN number to verify
   * @param referenceId - Unique reference ID for tracking the request
   * @param consent - User consent flag ('Y' or 'N')
   * @param purpose - Purpose of PAN verification
   * @returns Verification result with PAN holder details
   */
  verifyPAN(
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
  }>;

  /**
   * Get PAN verification status
   * @param referenceId - Reference ID used during verification
   * @returns Current status of the PAN verification
   */
  getVerificationStatus?(referenceId: string): Promise<{
    success: boolean;
    status: string;
    data?: any;
  }>;
}
