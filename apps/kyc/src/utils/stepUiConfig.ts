import { ONBOARDING_STEP } from '../constants/AppConstants';

export interface StepUiConfig {
  pageTitle?: string;
  pageDescription?: string;
  pageIconUrl?: string;
  sso?: {
    pageTitle?: string;
    pageDescription?: string;
    pageIconUrl?: string;
    iconUrl?: string;
    buttonTitle?: string;
    loginSuccessToastText?: string;
  };
  manual?: {
    pageTitle?: string;
    pageDescription?: string;
    placeholderText?: string;
    iconUrl?: string;
    ssoIconUrl?: string;
    buttonTitle?: string;
    note?: string;
    infoText?: string;
    cta?: {
      text: string;
      type: number;
    };
    otpVerification?: {
      pageTitle?: string;
      pageDescription?: string;
      editIconUrl?: string;
      resentOtpText?: string;
      infoText?: string;
      cta?: {
        text: string;
        type: number;
      };
    };
  };
}

const STEP_UI_CONFIG: Record<string, StepUiConfig> = {
  [ONBOARDING_STEP.MOBILE_VERIFICATION]: {
    pageTitle: 'Verify your mobile number',
    pageDescription: 'Enter the OTP sent to your registered mobile number to proceed',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      placeholderText: 'Enter OTP',
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: OTP is valid for 5 minutes',
      cta: {
        text: 'VERIFY OTP',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.EMAIL_VERIFICATION]: {
    sso: {
      pageTitle: 'Verify your email',
      pageDescription: 'All communications related to your trading account will be sent to this email address',
      pageIconUrl: 'https://picsum.photos/200/300',
      iconUrl: 'https://picsum.photos/20/20',
      buttonTitle: 'CONTINUE WITH GOOGLE',
      loginSuccessToastText: 'Log in Successful',
    },
    manual: {
      pageTitle: 'Email Address',
      pageDescription: 'All communications related to your trading account will be sent to this email address',
      placeholderText: 'Enter your email address',
      ssoIconUrl: 'https://picsum.photos/20/20',
      buttonTitle: 'CONTINUE WITH GOOGLE',
      infoText: "Note: Please check your SPAM folder in case you didn\'t receive the OTP in Inbox",
      cta: {
        text: 'CONTINUE',
        type: 0,
      },
      otpVerification: {
        pageTitle: 'Email OTP',
        pageDescription: 'Enter the OTP sent to ${mail}',
        editIconUrl: '',
        resentOtpText: 'Having Trouble? Request new OTP in ${time}',
        infoText: "Note: Please check your SPAM folder in case you didn\'t receive the OTP in Inbox",
        cta: {
          text: 'VERIFY OTP',
          type: 0,
        },
      },
    },
  },

  [ONBOARDING_STEP.PAN_VERIFICATION]: {
    pageTitle: 'Verify your PAN',
    pageDescription: 'Enter your PAN details to verify your identity',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      placeholderText: 'Enter your PAN number',
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: Your PAN must be linked to your Aadhaar for successful verification',
      cta: {
        text: 'VERIFY PAN',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.PAN_IMAGE_UPLOAD]: {
    pageTitle: 'Upload PAN card',
    pageDescription: 'Please upload a clear photo of your PAN card for verification',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: Ensure the image is clear and all details are visible',
      cta: {
        text: 'UPLOAD PAN',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.AADHAAR_VERIFICATION]: {
    pageTitle: 'Verify your Aadhaar',
    pageDescription: 'Link your Aadhaar to complete KYC verification',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      placeholderText: 'Enter your Aadhaar number',
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: Your Aadhaar must be linked with a valid mobile number',
      cta: {
        text: 'VERIFY AADHAAR',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.PERSONAL_DETAILS]: {
    pageTitle: 'Personal details',
    pageDescription: 'Please provide your personal details to proceed',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'SAVE & CONTINUE',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.BANK_DETAILS]: {
    pageTitle: 'Add bank account',
    pageDescription: 'Link your bank account for smooth transactions',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      placeholderText: 'Enter your bank account number',
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: Only savings accounts are supported',
      cta: {
        text: 'VERIFY BANK',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.LIVELINESS_DETECTION]: {
    pageTitle: 'Face verification',
    pageDescription: 'Complete a quick face scan to verify your identity',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: Ensure you are in a well-lit environment',
      cta: {
        text: 'START SCAN',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.DECLARATION]: {
    pageTitle: 'Declaration',
    pageDescription: 'Please read and accept the terms and conditions to proceed',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'ACCEPT & CONTINUE',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.SIGNATURE]: {
    pageTitle: 'Add your signature',
    pageDescription: 'Draw or upload your signature for your trading account',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: Your signature must match your official documents',
      cta: {
        text: 'SAVE SIGNATURE',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.NOMINEE]: {
    pageTitle: 'Add nominee',
    pageDescription: 'Add a nominee for your trading account',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'ADD NOMINEE',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.INCOME_PROOF]: {
    pageTitle: 'Upload income proof',
    pageDescription: 'Upload a valid income proof document to activate F&O trading',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: Accepted documents: salary slip, bank statement, ITR',
      cta: {
        text: 'UPLOAD DOCUMENT',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.AADHAAR_E_SIGN_DOCUMENTS]: {
    pageTitle: 'e-Sign documents',
    pageDescription: 'Sign the required documents digitally using your Aadhaar OTP',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: You will receive an OTP on your Aadhaar-linked mobile number',
      cta: {
        text: 'START e-SIGN',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.E_SIGN_COMPLETED]: {
    pageTitle: 'e-Sign complete',
    pageDescription: 'Your documents have been signed successfully',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'CONTINUE',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.VERIFICATION_PENDING]: {
    pageTitle: 'Verification in progress',
    pageDescription: 'Your application is under review. We will notify you once verification is complete.',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'CHECK STATUS',
        type: 1,
      },
    },
  },

  [ONBOARDING_STEP.VERIFIED]: {
    pageTitle: 'KYC complete',
    pageDescription: 'Congratulations! Your account has been successfully verified.',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'START TRADING',
        type: 1,
      },
    },
  },

  [ONBOARDING_STEP.USER_SETUP]: {
    pageTitle: 'Set up your account',
    pageDescription: 'Complete the initial setup to start your onboarding journey',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'GET STARTED',
        type: 0,
      },
    },
  },

  [ONBOARDING_STEP.COMPLETED]: {
    pageTitle: 'Onboarding complete',
    pageDescription: 'Your onboarding is complete. Welcome to your trading journey!',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'GO TO DASHBOARD',
        type: 1,
      },
    },
  },

  [ONBOARDING_STEP.RE_VERIFICATION]: {
    pageTitle: 'Re-verification required',
    pageDescription: 'Some of your details need to be re-verified. Please complete the process to continue.',
    pageIconUrl: 'https://picsum.photos/200/300',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'RE-VERIFY',
        type: 0,
      },
    },
  },
};

export function getStepUiConfig(step: string | null | undefined): StepUiConfig | null {
  if (!step) return null;
  return STEP_UI_CONFIG[step] ?? null;
}
