import { BankVerificationProvider } from '../enums/BankVerificationEnums';

export const BANK_VERIFICATION_CONFIG = {
  /** Provider used for RPD and bank account verification */
  BANK_VERIFY_PROVIDER: BankVerificationProvider.HYPERVERGE,
  HYPERVERGE: {
    CLIENT_ID: process.env.HYPERVERGE_CLIENT_ID ?? 'mih3cw',
    CLIENT_SECRET: process.env.HYPERVERGE_CLIENT_SECRET ?? 'HV:w1vaj6kfnkfxq3qwn',
  },
};
