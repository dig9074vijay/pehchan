import { PanVerificationProvider } from '../enums/PanVerificationEnums';

export const PAN_VERIFICATION_CONFIG = {
  PROVIDER: PanVerificationProvider.DECENTRO,
  ENABLE_SECONDARY_VERIFICATION: false,
  DECENTRO: {
    API_URL: 'https://in.decentro.tech/v2/kyc',
    CLIENT_ID: 'decentro_client_id',
    CLIENT_SECRET: 'decentro_client_secret',
    MODULE_SECRET: 'decentro_module_secret',
  },

  PROTEAN: {
    API_URL: 'https://api.protean.in',
    API_KEY: 'protean_api_key',
    API_SECRET: 'protean_api_secret',
  },

  SETU: {
    API_URL: 'https://api.setu.co',
    CLIENT_ID: 'setu_client_id',
    CLIENT_SECRET: 'setu_client_secret',
  },
};
