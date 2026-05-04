import { AccountAggregatorProvider } from '../enums/AccountAggregatorEnums';

export const ACCOUNT_AGGREGATOR_CONFIG = {
  /** Provider used for account aggregator consent creation */
  PROVIDER: AccountAggregatorProvider.HYPERVERGE,
  HYPERVERGE: {
    CLIENT_ID: process.env.HYPERVERGE_CLIENT_ID ?? 'mih3cw',
    CLIENT_SECRET: process.env.HYPERVERGE_CLIENT_SECRET ?? 'HV:w1vaj6kfnkfxq3qwn',
    BASE_URL: process.env.HYPERVERGE_BASE_URL ?? 'https://ind-engine.thomas.hyperverge.co',
    REDIRECT_URL: process.env.HYPERVERGE_AA_REDIRECT_URL ?? '',
  },
};
