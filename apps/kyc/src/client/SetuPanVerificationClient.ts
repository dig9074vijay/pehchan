import { Service } from 'typedi';
import { BasePanVerificationClient } from './BasePanVerificationClient';
import { PAN_VERIFICATION_CONFIG } from '../config/panVerificationConfig';

/**
 * Setu PAN Verification Client
 * Implementation using Setu API
 */
@Service()
export class SetuPanVerificationClient extends BasePanVerificationClient {
  protected config = {
    name: 'Setu',
    apiUrl: PAN_VERIFICATION_CONFIG.SETU.API_URL,
    headers: {
      'X-CLIENT-ID': PAN_VERIFICATION_CONFIG.SETU.CLIENT_ID,
      'X-CLIENT-SECRET': PAN_VERIFICATION_CONFIG.SETU.CLIENT_SECRET,
      'Content-Type': 'application/json',
    },
    txnIdPrefix: 'SETU',
    logPrefix: 'SetuPanClient',
  };

  // Provider-specific methods can be added here if needed
  // protected getVerificationEndpoint(): string {
  //   return `${this.config.apiUrl}/pan/verify`;
  // }
}
