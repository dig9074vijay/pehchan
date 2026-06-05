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
  pageTitle?: string;
  pageDescription?: string;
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
  panVerification?: {
    aadhaarPanLinkError?: {
      pageTitle?: string;
      pageDescription?: string;
      screenType?: string;
      stepper?: { currentStep: number; totalSteps: number; progress: number };
      statusIcon?: { type: string; icon: string; iconUrl: string };
      infoCard?: {
        title: string;
        steps: Array<{ step: number; text: string }>;
      };
      helpText?: string;
      cta?: { text: string; type: number; disabled: boolean; action: { type: string; endpoint: string; method: string } };
      secondaryAction?: { text: string; type: number; action: { type: string; endpoint: string; method: string } };
      support?: { enabled: boolean; text: string; action: { type: string; url: string } };
    };
  };
  panConfirmation?: {
    pageTitle?: string;
    pageDescription?: string;
    stepper?: { currentStep: number; totalSteps: number; progress: number };
    panCard?: {
      status?: string;
      panNumber?: string;
      subtitle?: string;
      iconUrl?: string;
      backgroundColor?: string;
    };
    details?: {
      fullName?: { label: string; value: string };
      dob?: { label: string; value: string };
      aadhaarLinkStatus?: { label: string; value: string; status: string; iconUrl: string };
    };
    manualEntry?: {
      text?: string;
      actionText?: string;
      action?: { type: string; route: string };
    };
    footer?: { infoText?: string };
    cta?: {
      text: string;
      type: number;
      action?: { type: string; endpoint: string; method: string };
    };
  };
  manualPanEntry?: {
    pageTitle?: string;
    pageDescription?: string;
    stepper?: { currentStep: number; totalSteps: number; progress: number };
    form?: {
      panNumber?: {
        label: string;
        placeholderText: string;
        inputType: string;
        maxLength: number;
        regex: string;
        mandatory: boolean;
        errorText: string;
      };
      dob?: {
        label: string;
        placeholderText: string;
        inputType: string;
        format: string;
        mandatory: boolean;
        errorText: string;
      };
    };
    consent?: { isChecked: boolean; text: string };
    footer?: { infoText?: string };
    cta?: {
      text: string;
      type: number;
      disabled?: boolean;
      action?: { type: string; endpoint: string; method: string };
    };
  };
  ckycFlow?: {
    otpVerification?: {
      pageTitle?: string;
      pageDescription?: string;
      stepper?: { currentStep: number; totalSteps: number; progress: number };
      otp?: { length: number; inputType: string; masked: boolean; autoFocus: boolean; secureEntry: boolean };
      resendOtp?: {
        text: string;
        timer: number;
        enabled: boolean;
        action: { type: string; endpoint: string; method: string };
      };
      infoText?: string;
      cta?: { text: string; type: number; disabled: boolean; action: { type: string; endpoint: string; method: string } };
    };
    addressConfirmation?: {
      pageTitle?: string;
      pageDescription?: string;
      topRightAction?: { text: string; action: { type: string; endpoint: string; method: string } };
      stepper?: { currentStep: number; totalSteps: number; progress: number };
      addressCard?: { logoUrl: string; title: string; address: string };
      cta?: { text: string; type: number; action: { type: string; endpoint: string; method: string } };
    };
    ckycNotFound?: {
      pageTitle?: string;
      pageDescription?: string;
      stepper?: { currentStep: number; totalSteps: number; progress: number };
      statusIcon?: { type: string; iconUrl: string };
      infoCard?: { title: string; bulletPoints: string[] };
      cta?: { text: string; type: number; action: { type: string; url: string } };
    };
    selfieVerification?: {
      pageTitle?: string;
      pageDescription?: string;
      screenType?: string;
      stepper?: { currentStep: number; totalSteps: number; progress: number };
      permissions?: {
        camera?: { required: boolean; permissionText: string };
        location?: { required: boolean; permissionText: string };
      };
      instructions?: Array<{ id: number; icon: string; text: string }>;
      cameraConfig?: {
        cameraType: string;
        allowRetake: boolean;
        imageFormat: string;
        maxFileSizeInMB: number;
        quality: number;
        captureMode: string;
        faceDetection: {
          enabled: boolean;
          singleFaceOnly: boolean;
          requireCenteredFace: boolean;
          requireEyesVisible: boolean;
        };
      };
      validationRules?: {
        minBrightness: number;
        maxTiltAngle: number;
        blurDetection: boolean;
        faceCoveragePercentage: number;
      };
      errorMessages?: {
        cameraPermissionDenied: string;
        locationPermissionDenied: string;
        faceNotDetected: string;
        multipleFacesDetected: string;
        imageBlurred: string;
        lowLight: string;
      };
      cta?: {
        text: string;
        type: number;
        disabled: boolean;
        action: { type: string; endpoint: string; method: string };
      };
      postCapture?: {
        previewEnabled: boolean;
        retakeText: string;
        submitText: string;
        submitAction: { type: string; endpoint: string; method: string };
      };
    };
  };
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
  bankVerification?: {
    upi?: {
      pageTitle?: string;
      pageDescription?: string;
      pageIconUrl?: string;
      stepper?: { currentStep: number; totalSteps: number };
      secondaryAction?: { text: string; action: string };
      cta?: { text: string; type: number; action: string };
      loader?: {
        enabled: boolean;
        overlayOpacity: number;
        loaderType: string;
        title: string;
        subtitle: string;
        dismissible: boolean;
      };
      failure?: {
        pageTitle?: string;
        pageDescription?: string;
        illustrationUrl?: string;
        troubleshooting?: { title: string; points: string[] };
        primaryCta?: { text: string; type: number; action: string };
        secondaryAction?: { text: string; action: string };
      };
    };
    manual?: {
      selectBank?: {
        pageTitle?: string;
        stepLabel?: string;
        searchPlaceholder?: string;
        popularBanksTitle?: string;
        allBanksTitle?: string;
        cta?: { text: string; type: number; action: string };
        bankList?: {
          showPopularBanks: boolean;
          enableSearch: boolean;
          bankTileStyle: string;
          searchableFields: string[];
        };
      };
      searchBankBranch?: {
        pageTitle?: string;
        selectedBankChip?: { show: boolean };
        searchPlaceholder?: string;
        cta?: { text: string; type: number; action: string };
        branchList?: {
          searchableFields: string[];
          itemTemplate?: { title: string; subtitle: string };
        };
      };
      confirmBankDetails?: {
        bottomSheet: boolean;
        title: string;
        fields: Array<{ label: string; value: string }>;
        primaryCta?: { text: string; type: number; action: string };
        secondaryAction?: { text: string; action: string };
      };
      enterBankDetails?: {
        pageTitle?: string;
        selectedBankChip?: { show: boolean };
        fields?: {
          accountNumber?: { label: string; placeholderText: string; keyboardType: string };
          upiId?: { label: string; placeholderText: string; keyboardType: string };
        };
        helperText?: string;
        validation?: {
          accountNumber?: { regex: string; errorText: string };
          upiId?: { regex: string; errorText: string };
        };
        cta?: { text: string; type: number; action: string };
      };
      verificationLoader?: {
        enabled: boolean;
        overlayOpacity: number;
        loaderType: string;
        dismissible: boolean;
      };
      failure?: {
        pageTitle?: string;
        pageDescription?: string;
        illustrationUrl?: string;
        troubleshooting?: { title: string; points: string[] };
        primaryCta?: { text: string; type: number; action: string };
        secondaryAction?: { text: string; action: string };
      };
    };
  };
  incomeVerification?: {
    stepLabel?: string;
    pageTitle?: string;
    pageDescription?: string;
    pageIconUrl?: string;
    footerText?: string;
    uploadManuallyLink?: string;
    cta?: { text: string; type: number };
  };
  manualUpload?: {
    stepLabel?: string;
    pageTitle?: string;
    pageDescription?: string;
    selectDocumentLabel?: string;
    documentTypes?: Array<{ label: string; value: string; isDefault?: boolean }>;
    uploadField?: {
      placeholder: string;
      acceptedFormats: string[];
      errorText: string;
    };
    passwordProtected?: {
      checkboxLabel: string;
      passwordPlaceholder: string;
    };
    toastMessages?: {
      decryptError: string;
      success: string;
    };
    cta?: { text: string; type: number; loadingText?: string };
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
    panVerification: {
      aadhaarPanLinkError: {
        pageTitle: "Can't Proceed",
        pageDescription: 'Your Aadhaar is not linked to this PAN. This is required by SEBI to open a demat account.',
        screenType: 'blocking_error',
        stepper: { currentStep: 1, totalSteps: 3, progress: 0.33 },
        statusIcon: {
          type: 'error',
          icon: 'aadhaar_pan_not_linked',
          iconUrl: 'https://cdn.example.com/icons/pan-link-error.png',
        },
        infoCard: {
          title: 'How to fix this',
          steps: [
            { step: 1, text: 'Visit incometax.gov.in' },
            { step: 2, text: 'Go to Link Aadhaar section' },
            { step: 3, text: "Come back once it's done (takes 24 hrs)" },
          ],
        },
        helpText: 'PAN-Aadhaar linking is mandatory as per SEBI guidelines.',
        cta: {
          text: 'SAVE PROGRESS & EXIT',
          type: 0,
          disabled: false,
          action: { type: 'api', endpoint: '/pan/save-progress', method: 'POST' },
        },
        secondaryAction: {
          text: 'TRY AGAIN',
          type: 1,
          action: { type: 'api', endpoint: '/pan/retry-verification', method: 'GET' },
        },
        support: {
          enabled: true,
          text: 'Need help? Contact support',
          action: { type: 'deeplink', url: 'app://support' },
        },
      },
    },
    panConfirmation: {
      pageTitle: 'We found your PAN',
      pageDescription: 'Fetched from your mobile number. Please confirm the details below.',
      stepper: { currentStep: 1, totalSteps: 3, progress: 0.35 },
      panCard: {
        status: 'verified',
        panNumber: 'ABCDE1234F',
        subtitle: 'Linked to your mobile number',
        iconUrl: 'https://cdn.example.com/icons/pan-verified.png',
        backgroundColor: '#DFF3E8',
      },
      details: {
        fullName: { label: 'Name as per PAN', value: 'Rahul Sharma' },
        dob: { label: 'Date of birth', value: '14 Mar 1988' },
        aadhaarLinkStatus: {
          label: 'Aadhaar-Pan Link',
          value: 'Verified',
          status: 'success',
          iconUrl: 'https://cdn.example.com/icons/check-green.png',
        },
      },
      manualEntry: {
        text: 'Not your details?',
        actionText: 'Enter PAN manually',
        action: { type: 'navigate', route: 'manual_pan_entry' },
      },
      footer: { infoText: 'Verified via NSDL - Data is encrypted' },
      cta: {
        text: 'CONFIRM & CONTINUE',
        type: 0,
        action: { type: 'api', endpoint: '/kyc/pan/confirm', method: 'POST' },
      },
    },
    manualPanEntry: {
      pageTitle: 'PAN Details',
      pageDescription: 'Please enter PAN Number and DOB',
      stepper: { currentStep: 1, totalSteps: 3, progress: 0.35 },
      form: {
        panNumber: {
          label: 'PAN Number',
          placeholderText: 'Enter 10 Digit PAN Number',
          inputType: 'text',
          maxLength: 10,
          regex: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$',
          mandatory: true,
          errorText: 'Please enter a valid PAN number',
        },
        dob: {
          label: 'Date of Birth',
          placeholderText: 'Date of Birth (in DD/MM/YYYY)',
          inputType: 'date',
          format: 'DD/MM/YYYY',
          mandatory: true,
          errorText: 'Please enter a valid DOB',
        },
      },
      consent: { isChecked: true, text: 'I agree to download my CKYC document from CERSAI.' },
      footer: { infoText: 'Your PAN details are securely verified and encrypted.' },
      cta: {
        text: 'VERIFY',
        type: 0,
        disabled: true,
        action: { type: 'api', endpoint: '/kyc/pan/verify', method: 'POST' },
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
      cta: { text: 'VERIFY AADHAAR', type: 0 },
    },
    ckycFlow: {
      otpVerification: {
        pageTitle: 'CKYC Download',
        pageDescription: 'Enter the OTP sent by CERSAI',
        stepper: { currentStep: 1, totalSteps: 3, progress: 0.35 },
        otp: { length: 6, inputType: 'numeric', masked: false, autoFocus: true, secureEntry: false },
        resendOtp: {
          text: 'Having trouble? Request new OTP in ${time}',
          timer: 40,
          enabled: false,
          action: { type: 'api', endpoint: '/ckyc/resend-otp', method: 'POST' },
        },
        infoText: "Note: Please check your SPAM folder in case you didn't receive the OTP in Inbox",
        cta: {
          text: 'VERIFY OTP',
          type: 0,
          disabled: true,
          action: { type: 'api', endpoint: '/ckyc/verify-otp', method: 'POST' },
        },
      },
      addressConfirmation: {
        pageTitle: 'Confirm Your Address',
        pageDescription: '',
        topRightAction: {
          text: 'FETCH ADDRESS',
          action: { type: 'api', endpoint: '/ckyc/fetch-address', method: 'GET' },
        },
        stepper: { currentStep: 1, totalSteps: 3, progress: 0.35 },
        addressCard: {
          logoUrl: 'https://cdn.example.com/images/aadhaar-banner.png',
          title: 'Address',
          address: '',
        },
        cta: {
          text: 'YES, CONFIRM',
          type: 0,
          action: { type: 'api', endpoint: '/ckyc/confirm-address', method: 'POST' },
        },
      },
      ckycNotFound: {
        pageTitle: 'CKYC not found!',
        pageDescription: 'We will use Digilocker to fetch your Aadhaar address instead.',
        stepper: { currentStep: 1, totalSteps: 3, progress: 0.35 },
        statusIcon: { type: 'error', iconUrl: 'https://cdn.example.com/icons/ckyc-not-found.png' },
        infoCard: {
          title: 'Sign in to Digilocker to share your Aadhaar address with ZO Invest.',
          bulletPoints: ['Aadhaar address - read access only', 'No other documents are accessed'],
        },
        cta: {
          text: 'OPEN DIGILOCKER',
          type: 0,
          action: { type: 'deeplink', url: 'digilocker://authorize' },
        },
      },
      selfieVerification: {
        pageTitle: 'Take a Selfie',
        pageDescription: 'This is for verification purpose',
        screenType: 'selfie_capture',
        stepper: { currentStep: 2, totalSteps: 3, progress: 0.66 },
        permissions: {
          camera: { required: true, permissionText: 'Allow camera access to capture your selfie' },
          location: { required: true, permissionText: 'Allow location access for verification' },
        },
        instructions: [
          { id: 1, icon: 'straight_face', text: 'Please keep a straight face.' },
          { id: 2, icon: 'glasses', text: 'Wearing glasses? Make sure we can clearly see your eyes.' },
          { id: 3, icon: 'camera_location', text: 'Kindly allow access to your location and camera on this browser for verification.' },
        ],
        cameraConfig: {
          cameraType: 'front',
          allowRetake: true,
          imageFormat: 'jpeg',
          maxFileSizeInMB: 5,
          quality: 0.8,
          captureMode: 'photo',
          faceDetection: {
            enabled: true,
            singleFaceOnly: true,
            requireCenteredFace: true,
            requireEyesVisible: true,
          },
        },
        validationRules: {
          minBrightness: 40,
          maxTiltAngle: 15,
          blurDetection: true,
          faceCoveragePercentage: 70,
        },
        errorMessages: {
          cameraPermissionDenied: 'Camera permission is required to continue.',
          locationPermissionDenied: 'Location permission is required for verification.',
          faceNotDetected: 'No face detected. Please align your face properly.',
          multipleFacesDetected: 'Multiple faces detected. Ensure only one person is visible.',
          imageBlurred: 'Image is blurry. Please retake the selfie.',
          lowLight: 'Lighting is too low. Please move to a brighter area.',
        },
        cta: {
          text: 'OPEN CAMERA',
          type: 0,
          disabled: false,
          action: { type: 'camera', endpoint: '/ckyc/capture-selfie', method: 'POST' },
        },
        postCapture: {
          previewEnabled: true,
          retakeText: 'RETAKE',
          submitText: 'SUBMIT SELFIE',
          submitAction: { type: 'api', endpoint: '/ckyc/upload-selfie', method: 'POST' },
        },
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

  [ONBOARDING_STEP.BANK_VERIFICATION]: {
    bankVerification: {
      upi: {
        pageTitle: 'Verify Bank Account',
        pageDescription: 'Pay ₹1 from your bank account you wish to link via UPI. The amount will be refunded in 2 business days.',
        pageIconUrl: 'https://cdn.example.com/assets/kyc/bank-verification-upi.png',
        stepper: {
          currentStep: 2,
          totalSteps: 5,
        },
        secondaryAction: {
          text: 'VERIFY MANUALLY',
          action: 'manual_verification',
        },
        cta: {
          text: 'VERIFY USING UPI',
          type: 1,
          action: 'initiate_upi_verification',
        },
        loader: {
          enabled: true,
          overlayOpacity: 0.65,
          loaderType: 'spinner',
          title: 'Please wait while your payment is being verified.',
          subtitle: 'You will be redirected automatically',
          dismissible: false,
        },
        failure: {
          pageTitle: 'Verification Failed',
          pageDescription: 'The bank details you entered may be incorrect, inactive, or temporarily unavailable.',
          illustrationUrl: 'https://cdn.example.com/assets/kyc/verification-failed.png',
          troubleshooting: {
            title: 'How to fix this',
            points: ['Ensure the UPI ID is correct', 'Make sure the bank account is active'],
          },
          primaryCta: {
            text: 'TRY AGAIN',
            type: 1,
            action: 'retry_upi_verification',
          },
          secondaryAction: {
            text: 'VERIFY USING UPI',
            action: 'navigate_to_upi_verification',
          },
        },
      },
      manual: {
        selectBank: {
          pageTitle: 'Select your Bank',
          stepLabel: '2. BANK VERIFICATION',
          searchPlaceholder: 'Search',
          popularBanksTitle: 'Popular banks',
          allBanksTitle: 'All Banks',
          cta: {
            text: 'NEXT',
            type: 1,
            action: 'select_bank_continue',
          },
          bankList: {
            showPopularBanks: true,
            enableSearch: true,
            bankTileStyle: 'outlined',
            searchableFields: ['bankName'],
          },
        },
        searchBankBranch: {
          pageTitle: 'Select your Bank',
          selectedBankChip: {
            show: true,
          },
          searchPlaceholder: 'Search your bank’s IFSC',
          cta: {
            text: 'NEXT',
            type: 1,
            action: 'select_branch_continue',
          },
          branchList: {
            searchableFields: ['ifsc', 'branchName', 'city'],
            itemTemplate: {
              title: '${city} - ${ifsc}',
              subtitle: '${branchName} | ${address}',
            },
          },
        },
        confirmBankDetails: {
          bottomSheet: true,
          title: 'Your Bank Details',
          fields: [
            {
              label: 'IFSC Code',
              value: '${ifscCode}',
            },
            {
              label: 'Address',
              value: '${address}',
            },
            {
              label: 'City',
              value: '${city}',
            },
            {
              label: 'District',
              value: '${district}',
            },
            {
              label: 'State',
              value: '${state}',
            },
          ],
          primaryCta: {
            text: 'LOOKS GOOD',
            type: 1,
            action: 'confirm_bank_details',
          },
          secondaryAction: {
            text: 'NOT MY BANK',
            action: 'edit_bank_selection',
          },
        },
        enterBankDetails: {
          pageTitle: 'Select your Bank',
          selectedBankChip: {
            show: true,
          },
          fields: {
            accountNumber: {
              label: 'Account Number *',
              placeholderText: 'Enter account number',
              keyboardType: 'numeric',
            },
            upiId: {
              label: 'UPI ID / VPA',
              placeholderText: 'Enter UPI ID',
              keyboardType: 'email-address',
            },
          },
          helperText: 'We will transfer ₹1 to your account to verify.',
          validation: {
            accountNumber: {
              regex: '^[0-9]{9,18}$',
              errorText: 'Please enter valid account details',
            },
            upiId: {
              regex: '^[a-zA-Z0-9.\\-_]{2,256}@[a-zA-Z]{2,64}$',
              errorText: 'Please enter a valid UPI ID',
            },
          },
          cta: {
            text: 'NEXT',
            type: 1,
            action: 'manual_bank_verification',
          },
        },
        verificationLoader: {
          enabled: true,
          overlayOpacity: 0.7,
          loaderType: 'spinner',
          dismissible: false,
        },
        failure: {
          pageTitle: 'Verification Failed',
          pageDescription: 'The bank details you entered may be incorrect, inactive, or temporarily unavailable.',
          illustrationUrl: 'https://cdn.example.com/assets/kyc/verification-failed.png',
          troubleshooting: {
            title: 'How to fix this',
            points: ['Ensure the UPI ID is correct', 'Make sure the bank account is active'],
          },
          primaryCta: {
            text: 'TRY AGAIN',
            type: 1,
            action: 'retry_manual_bank_verification',
          },
          secondaryAction: {
            text: 'VERIFY USING UPI',
            action: 'navigate_to_upi_verification',
          },
        },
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
    pageTitle: 'Income Verification',
    pageDescription: 'This is required for F&O trading as per regulations. Verify your income proof via your Mobile Number.',
    pageIconUrl: 'https://picsum.photos/200/300',
    verificationFailure: {
      pageTitle: 'Verification Failed',
      pageDescription: 'We were unable to complete your income verification.',
      pageIconUrl: 'https://picsum.photos/20/20',
      ctaList: [
        {
          title: 'TRY AGAIN',
          eventTitle: null,
          type: 1,
          isPrimary: true,
          winzoButtonType: 2,
        },
      ],
      uploadManuallyLink: 'UPLOAD MANUALLY',
    },
    incomeVerification: {
      stepLabel: '4. INCOME VERIFICATION',
      pageTitle: 'Income Verification',
      pageDescription: 'This is required for F&O trading as per regulations. Verify your income proof via your Mobile Number.',
      pageIconUrl: 'https://picsum.photos/200/300',
      footerText: 'Access your bank account instantly and securely via SETU',
      uploadManuallyLink: 'UPLOAD MANUALLY',
      cta: { text: 'VERIFY USING MOBILE NUMBER', type: 0 },
    },
    manualUpload: {
      stepLabel: '4. INCOME VERIFICATION (MANUALLY)',
      pageTitle: 'Upload Documents',
      pageDescription: 'Upload any of the given documents as an income proof to enable F&O.',
      selectDocumentLabel: 'Select Document',
      documentTypes: [
        { label: 'Latest Income-Tax Return (ITR) acknowledgment', value: 'it_return', isDefault: true },
        { label: 'Bank statement (last 6 months)', value: 'bank_statement' },
        { label: 'Salary slips (last 3 months)', value: 'salary_slip' },
        { label: 'Form 16 (latest)', value: 'form_16' },
      ],
      uploadField: {
        placeholder: 'Upload Document',
        acceptedFormats: ['pdf', 'doc'],
        errorText: "This file type isn't supported. Please upload a PDF or DOC.",
      },
      passwordProtected: {
        checkboxLabel: 'Check if the document is password protected',
        passwordPlaceholder: 'Enter the document password here',
      },
      toastMessages: {
        decryptError: 'Unable to decrypt the proof of income',
        success: 'Income details saved!',
      },
      cta: { text: 'NEXT', type: 0, loadingText: '...' },
    },
  },

  [ONBOARDING_STEP.AADHAAR_E_SIGN_DOCUMENTS]: {
    pageStep: '5. E-SIGN',
    pageTitle: 'Aadhaar E-Sign',
    pageDescription: 'You will receive an OTP on the number linked to your Aadhaar Card.',
    pageIconUrl: 'https://your-cdn.com/images/aadhaar-esign.png',

    illustration: {
      type: 'document-sign',
      iconUrl: 'https://your-cdn.com/images/aadhaar-esign-illustration.png',
    },

    cta: {
      text: 'E-SIGN AADHAAR',
      type: 0,
    },

    theme: {
      primaryColor: '#8B2CF5',
      backgroundColor: '#E5E5E5',
      ctaGradient: {
        start: '#46D000',
        end: '#008A00',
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
    pageStatus: 'SUBMISSION SUCCESSFUL',

    pageTitle: 'KYC Verification Pending',

    pageDescription: 'Verification within next 24-72 hrs.',

    pageIconUrl: 'https://your-cdn.com/images/kyc-verification-pending.png',

    timeline: [
      {
        status: 'completed',
        title: 'Submitted',
        description: 'Your onboarding application has been submitted.',
        icon: 'success',
      },
      {
        status: 'in_progress',
        title: 'Verification',
        description: 'Please wait for 24-72 hrs business days until the Exchange verified your details.',
        icon: 'pending',
      },
      {
        status: 'upcoming',
        title: 'Approved',
        description: 'Your account will be activated once verification is completed.',
        icon: 'pending',
      },
    ],

    cta: {
      text: 'BACK TO ZO INVEST',
      type: 0,
    },

    theme: {
      primaryColor: '#8B2CF5',
      backgroundColor: '#E5E5E5',
      ctaGradient: {
        start: '#46D000',
        end: '#008A00',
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
