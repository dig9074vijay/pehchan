import { Service } from 'typedi';
import { BasePanVerificationClient } from './BasePanVerificationClient';
import { PAN_VERIFICATION_CONFIG } from '../config/panVerificationConfig';

/**
 * Decentro PAN Verification Client
 * Implementation using Decentro API
 */
@Service()
export class DecentroPanVerificationClient extends BasePanVerificationClient {
  protected config = {
    name: 'Decentro',
    apiUrl: PAN_VERIFICATION_CONFIG.DECENTRO.API_URL,
    headers: {
      client_id: PAN_VERIFICATION_CONFIG.DECENTRO.CLIENT_ID,
      client_secret: PAN_VERIFICATION_CONFIG.DECENTRO.CLIENT_SECRET,
      module_secret: PAN_VERIFICATION_CONFIG.DECENTRO.MODULE_SECRET,
      'Content-Type': 'application/json',
    },
    txnIdPrefix: 'DCNTRO',
    logPrefix: 'DecentroPanClient',
  };

  protected getSuccessCode(): string {
    return 'S00000'; // Decentro-specific success code
  }

  // Provider-specific methods can be added here if needed
  // protected buildVerificationPayload(...): any {
  //   return {
  //     reference_id: referenceId,
  //     document_type: 'PAN',
  //     id_number: pan,
  //     consent: consent,
  //     purpose: purpose,
  //   };
  // }

  // protected getVerificationEndpoint(): string {
  //   return `${this.config.apiUrl}/pan/validation`;
  // }
}
