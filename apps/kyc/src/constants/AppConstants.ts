import 'dotenv/config';

export const PRODUCTION = 'production';
export const DEVELOPMENT = 'development';
export const nodeEnv = process.env.NODE_ENV;
export const SIGNUP_FLOW = 'signup';
export const LOGIN_FLOW = 'login';

export const OTP_CHANNELS: { [key: string]: 'sms' | 'email' } = {
  SMS: 'sms',
  EMAIL: 'email',
};

export const ONBOARDING_STEP = {
  MOBILE_VERIFICATION: 'mobile_verification',
  EMAIL_VERIFICATION: 'email_verification',
  PAN_VERIFICATION: 'pan_verification',
  AADHAAR_VERIFICATION: 'aadhaar_verification',
  PAN_IMAGE_UPLOAD: 'pan_image_upload',
  PERSONAL_DETAILS: 'personal_details',
  BANK_VERIFICATION: 'bank_verification',
  BANK_DETAILS: 'bank_details',
  LIVELINESS_DETECTION: 'liveliness_detection',
  DECLARATION: 'declaration',
  SIGNATURE: 'signature',
  NOMINEE: 'nominee',
  INCOME_PROOF: 'income_proof',
  AADHAAR_E_SIGN_DOCUMENTS: 'aadhaar_e_sign_documents',
  E_SIGN_COMPLETED: 'e_sign_completed',
  VERIFICATION_PENDING: 'verification_pending',
  VERIFIED: 'verified',
  RE_VERIFICATION: 're_verification',
  MODIFICATION: 'modification',
  USER_SETUP: 'user_setup',
  COMPLETED: 'completed',
};

export const WORKFLOW_TYPE = {
  SELFIE: 'SELFIE',
  SEBI: 'SEBI',
  AADHAAR: 'AADHAAR',
};

export const PAN_VERIFICATION_MODE = {
  PAN_NUMBER: 'pan_number',
  PAN_IMAGE: 'pan_image',
} as const;

export const AADHAAR_SEEDING_STATUS = {
  LINKED: 'LINKED',
  NOT_LINKED: 'NOT_LINKED',
  UNKNOWN: 'UNKNOWN',
} as const;
