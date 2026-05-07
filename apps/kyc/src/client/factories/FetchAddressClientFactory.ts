import { Container } from 'typedi';
import type { IFetchAddressClient } from '../../interfaces/FetchAddressClient';
import { HyperVergeFetchAddressClient } from '../HyperVerge/HyperVergeFetchAddressClient';

export class FetchAddressClientFactory {
  static getClient(): IFetchAddressClient {
    console.log('[FetchAddressClientFactory] Using provider: HYPERVERGE');
    return Container.get(HyperVergeFetchAddressClient);
  }
}
