import { Service } from 'typedi';
import { BasePanVerificationClient } from './BasePanVerificationClient';
import { PAN_VERIFICATION_CONFIG } from '../config/panVerificationConfig';

/**
 * Protean PAN Verification Client
 * Implementation using Protean OPV API
 */
@Service()
export class ProteanPanVerificationClient extends BasePanVerificationClient {
  protected config = {
    name: 'Protean',
    apiUrl: PAN_VERIFICATION_CONFIG.PROTEAN.API_URL,
    headers: {
      'X-API-KEY': PAN_VERIFICATION_CONFIG.PROTEAN.API_KEY,
      'X-API-SECRET': PAN_VERIFICATION_CONFIG.PROTEAN.API_SECRET,
      'Content-Type': 'application/json',
    },
    txnIdPrefix: 'PROTEAN',
    logPrefix: 'ProteanPanClient',
  };

  // Provider-specific methods can be added here if needed
  // protected getVerificationEndpoint(): string {
  //   return `${this.config.apiUrl}/v1/pan/verify`;
  // }
}
