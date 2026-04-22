import { Container } from 'typedi';
import { IPanVerificationClient } from '../interfaces/PanVerificationClient';
import { DecentroPanVerificationClient } from './DecentroPanVerificationClient';
import { ProteanPanVerificationClient } from './ProteanPanVerificationClient';
import { SetuPanVerificationClient } from './SetuPanVerificationClient';
import { PAN_VERIFICATION_CONFIG } from '../config/panVerificationConfig';
import { PanVerificationProvider } from '../enums/PanVerificationEnums';

/**
 * PAN Verification Client Factory
 * Returns the configured PAN verification client based on settings
 *
 * To switch providers, change the PROVIDER setting in config/panVerificationConfig.ts:
 * - PROVIDER: 'decentro'
 * - PROVIDER: 'protean'
 * - PROVIDER: 'setu'
 */
export class PanVerificationClientFactory {
  /**
   * Get the active PAN verification client based on configuration
   */
  static getClient(): IPanVerificationClient {
    const provider = PAN_VERIFICATION_CONFIG.PROVIDER;

    console.log(`[PanVerificationFactory] Using provider: ${provider.toUpperCase()}`);

    switch (provider) {
      case PanVerificationProvider.DECENTRO:
        return Container.get(DecentroPanVerificationClient);

      case PanVerificationProvider.PROTEAN:
        return Container.get(ProteanPanVerificationClient);

      case PanVerificationProvider.SETU:
        return Container.get(SetuPanVerificationClient);

      default:
        console.warn(`[PanVerificationFactory] Unknown provider: ${provider}, falling back to Decentro`);
        return Container.get(DecentroPanVerificationClient);
    }
  }

  /**
   * Get provider name
   */
  static getProviderName(): string {
    return PAN_VERIFICATION_CONFIG.PROVIDER.toUpperCase();
  }

  /**
   * Check if secondary verification is enabled
   */
  static isSecondaryVerificationEnabled(): boolean {
    return PAN_VERIFICATION_CONFIG.ENABLE_SECONDARY_VERIFICATION;
  }
}
