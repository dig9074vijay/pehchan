/**
 * Example: Real Decentro PAN Verification Implementation
 *
 * This file shows how to implement the actual Decentro API integration
 * when API credentials are available.
 *
 * Steps to enable real API:
 * 1. Get Decentro API credentials (client_id, client_secret, module_secret)
 * 2. Add them to environment variables
 * 3. Uncomment the API call code in PanVerificationClient.ts
 * 4. Test with real PAN numbers
 */

import { Service } from 'typedi';
import axios from 'axios';
import { IPanVerificationClient } from '../interfaces/PanVerificationClient';
import { ConsentType, VerificationStatus, PanVerificationResponseCode } from '../enums/PanVerificationEnums';

@Service()
export class PanVerificationClientReal implements IPanVerificationClient {
  private readonly DECENTRO_API_URL = process.env.DECENTRO_API_URL || 'https://in.decentro.tech/v2/kyc';
  private readonly CLIENT_ID = process.env.DECENTRO_CLIENT_ID;
  private readonly CLIENT_SECRET = process.env.DECENTRO_CLIENT_SECRET;
  private readonly MODULE_SECRET = process.env.DECENTRO_MODULE_SECRET;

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
    // Validate consent
    if (consent !== ConsentType.YES) {
      return {
        success: false,
        message: 'User consent is required for PAN verification',
        responseCode: PanVerificationResponseCode.CONSENT_REQUIRED,
      };
    }

    // Prepare Decentro API payload
    const payload = {
      reference_id: referenceId,
      document_type: 'PAN',
      id_number: pan,
      consent: consent,
      purpose: purpose,
    };

    try {
      // Make actual API call to Decentro
      const response = await axios.post(`${this.DECENTRO_API_URL}/pan/validation`, payload, {
        headers: {
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
          module_secret: this.MODULE_SECRET,
          'Content-Type': 'application/json',
        },
      });

      // Parse Decentro response
      if (response.data.status === VerificationStatus.SUCCESS) {
        return {
          success: true,
          transactionId: response.data.decentroTxnId,
          status: response.data.status,
          data: {
            pan: response.data.data.id_number,
            name: response.data.data.name_on_card,
            nameOnCard: response.data.data.name_on_card,
            firstName: response.data.data.first_name,
            middleName: response.data.data.middle_name,
            lastName: response.data.data.last_name,
            title: response.data.data.title,
            lastUpdated: response.data.data.last_updated,
            panStatus: response.data.data.pan_status,
            aadhaarSeedingStatus: response.data.data.aadhaar_seeding_status,
            aadhaarSeedingStatusDesc: response.data.data.aadhaar_seeding_status_desc,
          },
          message: response.data.message,
          responseCode: response.data.responseCode,
        };
      } else {
        return {
          success: false,
          status: response.data.status,
          message: response.data.message || 'PAN verification failed',
          responseCode: response.data.responseCode,
        };
      }
    } catch (error: any) {
      console.error('[PanVerificationClient] Verification error:', error);

      // Handle API errors
      if (error.response) {
        return {
          success: false,
          message: error.response.data?.message || 'Failed to verify PAN with Decentro',
          responseCode: error.response.data?.responseCode || 'API_ERROR',
        };
      }

      return {
        success: false,
        message: 'Network error while verifying PAN',
        responseCode: 'NETWORK_ERROR',
      };
    }
  }

  async getVerificationStatus(referenceId: string): Promise<{
    success: boolean;
    status: string;
    data?: any;
  }> {
    try {
      // If Decentro provides a status check endpoint
      const response = await axios.get(`${this.DECENTRO_API_URL}/pan/validation/status/${referenceId}`, {
        headers: {
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
          module_secret: this.MODULE_SECRET,
        },
      });

      return {
        success: true,
        status: response.data.status,
        data: response.data.data,
      };
    } catch (error) {
      console.error('[PanVerificationClient] Status check error:', error);
      return {
        success: false,
        status: 'ERROR',
      };
    }
  }
}

/**
 * Environment Variables Required:
 *
 * DECENTRO_API_URL=https://in.decentro.tech/v2/kyc
 * DECENTRO_CLIENT_ID=your_client_id
 * DECENTRO_CLIENT_SECRET=your_client_secret
 * DECENTRO_MODULE_SECRET=your_module_secret
 *
 *
 * To switch to real implementation:
 *
 * Option 1: Replace the mock implementation
 * - Rename PanVerificationClient.ts to PanVerificationClientMock.ts
 * - Rename PanVerificationClientReal.ts to PanVerificationClient.ts
 *
 * Option 2: Use environment-based switching
 * In your container setup:
 * ```typescript
 * if (process.env.USE_REAL_PAN_VERIFICATION === 'true') {
 *   Container.set(PanVerificationClient, new PanVerificationClientReal());
 * }
 * ```
 */
