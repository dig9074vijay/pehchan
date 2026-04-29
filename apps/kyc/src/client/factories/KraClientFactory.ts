import { Container } from 'typedi';
import type { IKraClient } from '../../interfaces/KraClient';
import { PAN_VERIFICATION_CONFIG } from '../../config/panVerificationConfig';
import { PanVerificationProvider } from '../../enums/PanVerificationEnums';
import { HyperVergeKraClient } from '../HyperVerge/HyperVergeKraClient';

export class KraClientFactory {
  static getClient(): IKraClient {
    const provider = PAN_VERIFICATION_CONFIG.KRA_PROVIDER;
    console.log(`[KraClientFactory] Using provider: ${provider.toUpperCase()}`);

    switch (provider) {
      case PanVerificationProvider.HYPERVERGE:
        return Container.get(HyperVergeKraClient);
      default:
        console.warn(`[KraClientFactory] Unknown provider: ${provider}, falling back to HyperVerge`);
        return Container.get(HyperVergeKraClient);
    }
  }
}
