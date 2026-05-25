import { ONBOARDING_STEP } from '../constants/AppConstants';

export interface FormFieldAttributes {
  isLocked?: boolean;
  defaultValue: string;
  placeholder: string;
  title: string;
  deeplink: string;
  dropdownList?: { childField: any[]; isSelected: boolean; value: string; text: string }[];
  identifierType?: number;
  defaultId?: number;
  horizontalComponents?: FormField[];
}

export interface FormField {
  fieldType: number;
  identifier: string;
  iconUrl: string | null;
  fieldAttributes: FormFieldAttributes;
  isMandatory: boolean;
}

export interface CtaButton {
  title: string;
  eventTitle: string | null;
  type: number;
  isPrimary: boolean;
  winzoButtonType: number;
}

export interface StepUiConfig {
  pageTitle: string;
  pageDescription: string;
  pageIconUrl?: string;
  stepLabel?: string;
  [key: string]: any;
  selectionScreen?: {
    optionAddNomineeTitle: string;
    optionAddNomineeBadge?: string;
    optionAddNomineeDescription?: string;
    optionSkipTitle: string;
    optionSkipDescription?: string;
    cta: { text: string; type: number };
  };
  addNomineeScreen?: {
    nomineeCardHeaderPrefix: string;
    formComponents: FormField[];
    ctaList: CtaButton[];
  };
  sso?: {
    iconUrl: string;
    buttonTitle: string;
    loginSuccessToastText: string;
  };
  manual?: {
    placeholderText?: string;
    iconUrl?: string;
    buttonTitle?: string;
    note?: string;
    cta?: {
      text: string;
      type: number;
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
    pageTitle: 'Verify your email',
    pageDescription: 'All communications related to your trading account will be sent to this email address',
    pageIconUrl: 'https://picsum.photos/200/300',
    sso: {
      iconUrl: 'https://picsum.photos/20/20',
      buttonTitle: 'CONTINUE WITH GOOGLE',
      loginSuccessToastText: 'Log in Successful',
    },
    manual: {
      placeholderText: 'Enter your email address',
      iconUrl: 'https://picsum.photos/20/20',
      buttonTitle: 'CONTINUE WITH GOOGLE',
      note: "Note: Please check your SPAM folder in case you didn\'t receive the OTP in Inbox",
      cta: {
        text: 'CONTINUE',
        type: 0,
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
    pageTitle: 'Confirm your Profile',
    pageDescription: 'Please provide your personal details to proceed',
    pageIconUrl: 'https://picsum.photos/200/300',
    stepLabel: '3. PROFILE DETAILS',
    pageSubtitle: 'These details are collected as per official guidelines.',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      cta: {
        text: 'SAVE & CONTINUE',
        type: 0,
      },
    },
    genderLabel: 'Select your gender',
    genderOptions: ['Male', 'Female', 'Non Binary'],
    genderError: 'Please select your gender to proceed',
    fatherNameLabel: 'Father name (As per PAN Card)',
    fatherNamePlaceholder: 'Enter Parent Name',
    fatherNameError: "Please provide father's name",
    occupationLabel: 'Which occupation describes you?',
    occupationOptions: ['Business', 'Private Sector', 'Public Sector', 'Government Service', 'Professional', 'Others'],
    occupationError: 'Please select occupation to proceed',
    tradingExperienceLabel: 'What is your trading experience?',
    tradingExperiencePlaceholder: 'Select trading experience',
    tradingExperienceOptions: ['Below 1 year', '1-3 years', '3-5 years', 'Above 5 years'],
    tradingExperienceError: 'Please select your trading experience',
    incomeSegmentLabel: 'Your Annual Income',
    incomeSegmentPlaceholder: 'Select income range',
    incomeSegmentOptions: ['Less than ₹1 Lac', '1-5 Lac', '5-10 Lac', '1-25 Lac', '25 Lac-1 Cr', 'More than 1 Cr'],
    incomeSegmentError: 'Please select your annual income',
    segmentsLabel: 'Segment to activate',
    segmentsOptions: ['Equity (NSE)', 'Equity (BSE)', 'F&O (NSE)', 'F&O (BSE)'],
    segmentsError: 'Please select segment to proceed',
    ctaConfirmAndProceed: 'CONFIRM & PROCEED',
    termsPrefix: 'By continuing you confirm that the details and agree to the ',
    termsLinkText: 'Standard Fees',
    termsSuffix: ' and charges levied against your account.',
    termsLinkKey: 'standard_fees',
    fandoWarningModalTitle: 'Important Information Regarding Your Account',
    fandoWarningModalBodyPrefix: 'Based on the annual income you selected (less than 1 lakh), ',
    fandoWarningModalBodyHighlight: 'we might not be able to enable F&O segment',
    fandoWarningModalCtaReselect: 'RESELECT INCOME',
    fandoWarningModalCtaRemove: 'REMOVE F&O',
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
    pageTitle: 'Signature Verification',
    pageDescription: 'Draw or upload your signature for your trading account',
    pageIconUrl: 'https://picsum.photos/200/300',
    stepLabel: '3. PROFILE DETAILS',
    pageSubtitle: 'Provide your valid signature to verify below declarations',
    manual: {
      iconUrl: 'https://picsum.photos/20/20',
      note: 'Note: Your signature must match your official documents',
      cta: {
        text: 'SAVE SIGNATURE',
        type: 0,
      },
    },
    declarationTitle: 'By accepting, you are agreeing to the following conditions:',
    declarationPoint1: 'No regulatory action taken against the client in past 3 years.',
    declarationPoint2: "I'm an Indian citizen and residing in India.",
    declarationPoint3: "I'm not a PEP (politically exposed person) or related to a PEP.",
    runningAccountAuthLabel: 'Running Account Authorization for :',
    runningAccountAuthOptions: ['30 Days', '60 Days', '90 Days'],
    contractNoteLabel: 'Preferred mode to receive contract note:',
    contractNoteOptions: ['Electronics', 'Physical'],
    chooseSignatureTitle: 'Choose your signature',
    drawSignatureLink: 'OR DRAW YOUR SIGNATURE',
    drawSignatureTitle: 'Draw your signature below',
    clearButton: 'CLEAR',
    ctaButton: 'AGREE & PROCEED',
  },

  [ONBOARDING_STEP.NOMINEE]: {
    pageTitle: 'Add Nominees for your Investments',
    pageDescription: 'Add a nominee for your trading account',
    pageIconUrl: 'https://picsum.photos/200/300',
    stepLabel: '3. PROFILE DETAILS',
    selectionScreen: {
      optionAddNomineeTitle: 'Add Nominee',
      optionAddNomineeBadge: 'Recommended',
      optionAddNomineeDescription: 'Nominee details are required to designate a beneficiary for your account in case of unforeseen events.',
      optionSkipTitle: "I don't want to add nominees now",
      optionSkipDescription: 'Do it later from the profile settings',
      cta: { text: 'CONTINUE', type: 0 },
    },
    addNomineeScreen: {
      nomineeCardHeaderPrefix: 'NOMINEE #',
      formComponents: [
        {
          fieldType: 1,
          identifier: 'nomineeName',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: '',
            placeholder: 'Enter nominee name',
            title: 'Nominee Name',
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'relationship',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: '',
            placeholder: 'Enter your relationship with nominee',
            title: 'Relationship',
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'mobileNumber',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: '',
            placeholder: 'Enter Mobile Number',
            title: 'Mobile Number',
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'emailAddress',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: '',
            placeholder: 'Enter email address',
            title: 'Email Address',
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'addressLine1',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: '',
            placeholder: 'Enter address line 1',
            title: 'Address line 1',
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'addressLine2',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: '',
            placeholder: 'Enter address line 2 (Optional)',
            title: 'Address line 2',
            deeplink: '',
          },
          isMandatory: false,
        },
        {
          // Pincode + Share Percentage — side by side (fieldType 11)
          fieldType: 11,
          identifier: 'pincodeShareRow',
          iconUrl: null,
          fieldAttributes: {
            defaultValue: '',
            placeholder: '',
            title: '',
            deeplink: '',
            horizontalComponents: [
              {
                fieldType: 1,
                identifier: 'pincode',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: '',
                  placeholder: 'Enter pincode',
                  title: 'Pincode',
                  deeplink: '',
                },
                isMandatory: false,
              },
              {
                fieldType: 1,
                identifier: 'sharePercentage',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: '',
                  placeholder: 'eg: 50%',
                  title: 'Share Percentage',
                  deeplink: '',
                },
                isMandatory: false,
              },
            ],
          },
          isMandatory: false,
        },
        {
          // Document Type (dropdown) + Document Number — side by side (fieldType 11)
          fieldType: 11,
          identifier: 'documentRow',
          iconUrl: null,
          fieldAttributes: {
            defaultValue: '',
            placeholder: '',
            title: '',
            deeplink: '',
            horizontalComponents: [
              {
                fieldType: 8,
                identifier: 'documentType',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: '',
                  placeholder: 'Select type',
                  title: 'Document Type',
                  deeplink: '',
                  dropdownList: [],
                },
                isMandatory: false,
              },
              {
                fieldType: 1,
                identifier: 'documentNumber',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: '',
                  placeholder: 'Enter Number',
                  title: 'Document Number',
                  deeplink: '',
                },
                isMandatory: false,
              },
            ],
          },
          isMandatory: false,
        },
      ],
      ctaList: [
        {
          title: '+ ADD ANOTHER NOMINEE DETAILS',
          eventTitle: null,
          type: 2,
          isPrimary: false,
          winzoButtonType: 1,
        },
        {
          title: 'SAVE & CONTINUE',
          eventTitle: null,
          type: 1,
          isPrimary: true,
          winzoButtonType: 2,
        },
        {
          title: "I DON'T WANT TO ADD NOMINEES",
          eventTitle: null,
          type: 2,
          isPrimary: false,
          winzoButtonType: 1,
        },
      ],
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
