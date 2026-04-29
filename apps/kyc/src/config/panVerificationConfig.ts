import { PanVerificationProvider } from '../enums/PanVerificationEnums';

export const PAN_VERIFICATION_CONFIG = {
  /** Provider used for CKYC status check + download */
  CKYC_PROVIDER: PanVerificationProvider.HYPERVERGE,
  /** Provider used for KRA PAN status + details */
  KRA_PROVIDER: PanVerificationProvider.HYPERVERGE,
  /** Provider used for OPV (Online PAN Verification) */
  PAN_VERIFY_PROVIDER: PanVerificationProvider.HYPERVERGE,
  ENABLE_SECONDARY_VERIFICATION: false,
  HYPERVERGE: {
    API_URL: 'https://api.hyperverge.com/v2/kyc',
    CLIENT_ID: 'mih3cw',
    CLIENT_SECRET: 'HV:w1vaj6kfnkfxq3qwn',
    MODULE_SECRET: 'hyperverge_module_secret',
  },
};
