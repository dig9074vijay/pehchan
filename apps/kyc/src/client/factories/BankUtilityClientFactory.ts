import { Container } from 'typedi';
import type { IBankUtilityClient } from '../../interfaces/BankUtilityClient';
import { BANK_VERIFICATION_CONFIG } from '../../config/bankVerificationConfig';
import { BankVerificationProvider } from '../../enums/BankVerificationEnums';
import { HyperVergeBankUtilityClient } from '../HyperVerge/HyperVergeBankUtilityClient';

export class BankUtilityClientFactory {
  static getClient(): IBankUtilityClient {
    const provider = BANK_VERIFICATION_CONFIG.BANK_VERIFY_PROVIDER;
    console.log(`[BankUtilityClientFactory] Using provider: ${provider.toUpperCase()}`);

    switch (provider) {
      case BankVerificationProvider.HYPERVERGE:
        return Container.get(HyperVergeBankUtilityClient);
      default:
        console.warn(`[BankUtilityClientFactory] Unknown provider: ${provider}, falling back to HyperVerge`);
        return Container.get(HyperVergeBankUtilityClient);
    }
  }
}
