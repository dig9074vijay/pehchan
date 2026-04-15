export enum OnboardingStep {
  MOBILE_VERIFICATION = 'mobile_verification',
  EMAIL_VERIFICATION = 'email_verification',
  PAN_VERIFICATION = 'pan_verification',
  AADHAAR_VERIFICATION = 'aadhaar_verification',
  PAN_IMAGE_UPLOAD = 'pan_image_upload',
  PERSONAL_DETAILS = 'personal_details',
  UPLOAD_SIGNATURE = 'upload_signature',
  BANK_DETAILS = 'bank_details',
  LIVENESS_CHECK = 'liveness_check',
  LIVELINESS_DETECTION = 'liveliness_detection',
  DECLARATION = 'declaration',
  SIGNATURE = 'signature',
  NOMINEE = 'nominee',
  NOMINEE_DETAILS = 'nominee_details',
  SEGMENTS = 'segments',
  INCOME_PROOF = 'income_proof',
  GENERATE_E_SIGN = 'generate_e_sign',
  E_SIGN_DOCUMENTS = 'e_sign_documents',
  AADHAAR_E_SIGN_DOCUMENTS = 'aadhaar_e_sign_documents',
  E_SIGN_COMPLETED = 'e_sign_completed',
  VERIFICATION_PENDING = 'verification_pending',
  ONBOARDING_COMPLETED = 'onboarding_completed',
  VERIFIED = 'verified',
  RE_VERIFICATION = 're_verification',
  MODIFICATION = 'modification',
  USER_SETUP = 'user_setup',
  COMPLETED = 'completed',
}

export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
  NON_BINARY = 'Non-binary',
}

export enum MaritalStatus {
  MARRIED = 'Married',
  SINGLE = 'Single',
  OTHERS = 'Others',
}

export enum Occupation {
  SALARIED = 'Salaried',
  SELF_EMPLOYED = 'Self-Employed',
  BUSINESS = 'Business',
  PROFESSIONAL = 'Professional',
  STUDENT = 'Student',
  RETIRED = 'Retired',
  HOMEMAKER = 'Homemaker',
  OTHERS = 'Others',
}

export enum Income {
  BELOW_1L = 'Below 1 Lakh',
  BETWEEN_1L_5L = '1-5 Lakhs',
  BETWEEN_5L_10L = '5-10 Lakhs',
  BETWEEN_10L_25L = '10-25 Lakhs',
  ABOVE_25L = 'Above 25 Lakhs',
}

export enum TradingExperience {
  NO_EXPERIENCE = 'No Experience',
  LESS_THAN_1_YEAR = 'Less than 1 year',
  BETWEEN_1_3_YEARS = '1-3 years',
  MORE_THAN_3_YEARS = 'More than 3 years',
}

export enum Segment {
  NSE_CM = 'NSE_CM',
  NSE_FO = 'NSE_FO',
  NSE_CD = 'NSE_CD',
  BSE_CM = 'BSE_CM',
  BSE_FO = 'BSE_FO',
  BSE_CD = 'BSE_CD',
  MCX_COM = 'MCX_COM',
}

export enum Workflow {
  SELFIE = 'SELFIE',
  SEBI = 'SEBI',
  AADHAAR = 'AADHAAR',
}

export enum PANVerificationMode {
  NUMBER = 'number',
  IMAGE = 'image',
}

export enum AccountVerificationMode {
  DIGIO = 'digio',
  SETU = 'setu',
}

export enum AccountType {
  SAVINGS = 'SAVINGS',
  CURRENT = 'CURRENT',
  NRO = 'NRO',
  NRE = 'NRE',
}

export enum NomineeRelation {
  SPOUSE = 'Spouse',
  SON = 'Son',
  DAUGHTER = 'Daughter',
  FATHER = 'Father',
  MOTHER = 'Mother',
  BROTHER = 'Brother',
  SISTER = 'Sister',
  GRANDSON = 'Grand-Son',
  GRANDDAUGHTER = 'Grand-Daughter',
  GRANDFATHER = 'Grand-Father',
  GRANDMOTHER = 'Grand-Mother',
  NOT_PROVIDED = 'Not Provided',
  OTHERS = 'Others',
}

export enum IncomeProofDocumentType {
  BANK_STATEMENT = 'bank statement',
  FORM_16 = 'form 16',
  DP_HOLDING = 'dp holding',
  IT_RETURN = 'it return',
  SALARY_SLIP = 'salary slip',
  NET_WORTH_CERTIFICATE = 'net worth certificate',
}
