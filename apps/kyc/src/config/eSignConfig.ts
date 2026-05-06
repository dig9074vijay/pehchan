import { ESignProvider } from '../enums/ESignEnums';

export const ESIGN_CONFIG = {
  /** Provider used for e-sign document generation */
  ESIGN_PROVIDER: (process.env.ESIGN_PROVIDER as ESignProvider) ?? ESignProvider.HYPERVERGE,
  HYPERVERGE: {
    APP_ID: process.env.HYPERVERGE_CLIENT_ID ?? 'mih3cw',
    APP_KEY: process.env.HYPERVERGE_CLIENT_SECRET ?? 'HV:w1vaj6kfnkfxq3qwn',
    BASE_URL: process.env.HYPERVERGE_ESIGN_BASE_URL ?? 'https://ind-engine.thomas.hyperverge.co',
    REDIRECT_URL: process.env.HYPERVERGE_ESIGN_REDIRECT_URL ?? 'https://zoworld.co.in/',
    URL_TYPE: 'ASP',
  },
};
