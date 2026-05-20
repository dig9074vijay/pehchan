import { LaunchConfigResponse, SplashConfigResponse } from '../dto/app-config.dto';

export const LAUNCH_CONFIG: LaunchConfigResponse = {
  csData: JSON.stringify({
    transactionCategoryId: 10002101,
    transactionCategoryName: 'preLoginCustomerSupportWinzika',
    pageSource: 'preLoginCustomerSupportWinzika',
    eventParams: [
      { key: 'udId', value: '4486917201204' },
      { key: 'countryIso3', value: 'IND' },
    ],
    transactionAttribute: 101,
    udId: '4486917201204',
    countryIso3: 'IND',
  }),
  defaultCountryDetails: {
    numberValidationConfig: {
      phoneNumberLengths: [10],
      mobileBeginWith: ['6', '7', '8', '9'],
    },
    name: 'India',
    countryId: 101,
    countryMobileCode: '+91',
    iso2Code: 'IN',
    iso3Code: 'IND',
    flagImageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/4/41/Flag_of_India.svg/500px-Flag_of_India.svg.png',
    showFlag: true,
    id: 101,
  },
  fp: false,
  isGlobal: false,
  isNewUdid: true,
  localiseData: [
    {
      languageId: 'en',
      data: {
        loginScreen: {
          heading: 'Signup',
          inputHeading: {
            text: 'Verify your mobile number & ',
            highlight: 'Get $10',
          },
          inputPlaceholder: 'Mobile Number',
          ctaData: {
            primaryCta: {
              text: 'CONTINUE',
            },
          },
        },
        verifyOtpScreen: {
          heading: 'Verify OTP',
          subHeading: {
            text: 'Sent to ',
            editData: {
              logo: 'https://assets-stg.zoworld.app/zo-backoffice/file-uploads/assets/test/test-upload/edit_1779263054976.png',
              text: 'Edit',
            },
          },
          inputHeading: {
            text: 'Enter 6 Digit OTP',
          },
          ctaData: {
            primaryCta: {
              text: 'VERIFY',
            },
            secondaryCta: {
              text: 'RESEND OTP',
              resendTimerSeconds: 50,
            },
          },
        },
      },
    },
  ],
  permissions: [],
  soundSettingsV2: {
    enabledText: 'ON',
    disabledText: 'OFF',
    soundManager: [],
  },
  statusBarColor: '#1E092D',
  failureUiDuration: 2000,
  preSignupAnimation: {
    languageId: 'en',
  },
  allowDirectGuestLogin: true,
  userMigrationType: 3,
  consentData: null,
  bannerImage: null,
};

export const SPLASH_CONFIG: SplashConfigResponse = {
  mainImageUrl: 'https://assets-stg.zoworld.app/zo-backoffice/file-uploads/assets/test/test-upload/finance_splash_1779262979112.png',
  logoUrl: 'https://img.vinzo.in/winzo-backoffice/file-uploads/baazi_icons/Splash%20Winzo%20logo-1767864099369.png',
  lottieUrl: null,
  timeDurationInMillis: 500,
  loaderText: ['Initializing', 'Preparing your Investing adventure...', 'Curating your investing experience...', 'Almost there...'],
  statusBarColor: '#126AA5',
};
