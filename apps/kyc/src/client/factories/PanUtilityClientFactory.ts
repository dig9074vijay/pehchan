import { Container } from 'typedi';
import type { IPanUtilityClient } from '../../interfaces/PanUtilityClient';
import { PAN_VERIFICATION_CONFIG } from '../../config/panVerificationConfig';
import { PanVerificationProvider } from '../../enums/PanVerificationEnums';
import { HyperVergePanUtilityClient } from '../HyperVerge/HyperVergePanUtilityClient';

export class PanVerifyClientFactory {
  static getClient(): IPanUtilityClient {
    const provider = PAN_VERIFICATION_CONFIG.PAN_VERIFY_PROVIDER;
    console.log(`[PanVerifyClientFactory] Using provider: ${provider.toUpperCase()}`);

    switch (provider) {
      case PanVerificationProvider.HYPERVERGE:
        return Container.get(HyperVergePanUtilityClient);
      default:
        console.warn(`[PanVerifyClientFactory] Unknown provider: ${provider}, falling back to HyperVerge`);
        return Container.get(HyperVergePanUtilityClient);
    }
  }
}
