import { Container } from 'typedi';
import type { IAccountAggregatorClient } from '../../interfaces/AccountAggregatorClient';
import { ACCOUNT_AGGREGATOR_CONFIG } from '../../config/accountAggregatorConfig';
import { AccountAggregatorProvider } from '../../enums/AccountAggregatorEnums';
import { HyperVergeAccountAggregatorClient } from '../HyperVerge/HyperVergeAccountAggregatorClient';

export class AccountAggregatorClientFactory {
  static getClient(): IAccountAggregatorClient {
    const provider = ACCOUNT_AGGREGATOR_CONFIG.PROVIDER;
    console.log(`[AccountAggregatorClientFactory] Using provider: ${provider.toUpperCase()}`);

    switch (provider) {
      case AccountAggregatorProvider.HYPERVERGE:
        return Container.get(HyperVergeAccountAggregatorClient);
      default:
        console.warn(`[AccountAggregatorClientFactory] Unknown provider: ${provider}, falling back to HyperVerge`);
        return Container.get(HyperVergeAccountAggregatorClient);
    }
  }
}
