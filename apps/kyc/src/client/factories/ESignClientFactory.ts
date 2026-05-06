import { Container } from 'typedi';
import type { IESignClient } from '../../interfaces/ESignClient';
import { ESIGN_CONFIG } from '../../config/eSignConfig';
import { ESignProvider } from '../../enums/ESignEnums';
import { HyperVergeESignClient } from '../HyperVerge/HyperVergeESignClient';

export class ESignClientFactory {
  static getClient(): IESignClient {
    const provider = ESIGN_CONFIG.ESIGN_PROVIDER;
    console.log(`[ESignClientFactory] Using provider: ${provider.toUpperCase()}`);

    switch (provider) {
      case ESignProvider.HYPERVERGE:
        return Container.get(HyperVergeESignClient);
      default:
        console.warn(`[ESignClientFactory] Unknown provider: ${provider}, falling back to HyperVerge`);
        return Container.get(HyperVergeESignClient);
    }
  }
}
