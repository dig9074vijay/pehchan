import { Container } from 'typedi';
import type { ICKycClient } from '../../interfaces/CKycClient';
import { PAN_VERIFICATION_CONFIG } from '../../config/panVerificationConfig';
import { PanVerificationProvider } from '../../enums/PanVerificationEnums';
import { HyperVergeCKycClient } from '../HyperVerge/HyperVergeCKycClient';

export class CKycClientFactory {
  static getClient(): ICKycClient {
    const provider = PAN_VERIFICATION_CONFIG.CKYC_PROVIDER;
    console.log(`[CKycClientFactory] Using provider: ${provider.toUpperCase()}`);

    switch (provider) {
      case PanVerificationProvider.HYPERVERGE:
        return Container.get(HyperVergeCKycClient);
      default:
        console.warn(`[CKycClientFactory] Unknown provider: ${provider}, falling back to HyperVerge`);
        return Container.get(HyperVergeCKycClient);
    }
  }
}
