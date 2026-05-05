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
  NON_BINARY = 'Non binary',
}

export enum MaritalStatus {
  MARRIED = 'Married',
  SINGLE = 'Single',
  OTHERS = 'Others',
}

export enum Occupation {
  PRIVATE_SECTOR = 'Private Sector',
  PUBLIC_SECTOR = 'Public Sector',
  GOVERNMENT_SERVICE = 'Government Service',
  BUSINESS = 'Business',
  PROFESSIONAL = 'Professional',
  AGRICULTURIST = 'Agriculturist',
  RETIRED = 'Retired',
  HOUSEWIFE = 'Housewife',
  STUDENT = 'Student',
  SELF_EMPLOYED = 'Self Employed',
  OTHERS = 'Others',
}

export enum Income {
  BELOW_1_LAC = 'Below Rs 1 Lac',
  BETWEEN_1_5_LAC = '1-5 Lac',
  BETWEEN_5_10_LAC = '5-10 Lac',
  BETWEEN_10_25_LAC = '10-25 Lac',
  BETWEEN_25_LAC_1_CR = '25 Lac-1 Cr',
  MORE_THAN_1_CR = '>1 Cr',
}

export enum TradingExperience {
  NO_EXPERIENCE = 'No experience',
  BELOW_1_YEAR = 'Below 1 year',
  BETWEEN_1_2_YEARS = 'Between 1 to 2 years',
  BETWEEN_2_5_YEARS = 'Between 2 to 5 years',
  MORE_THAN_5_YEARS = 'More than 5 years',
}

export enum Segment {
  NSE_CM = 'NSE_CM',
  NSE_FO = 'NSE_FO',
  NSE_CD = 'NSE_CD',
  NSE_CO = 'NSE_CO',
  BSE_CM = 'BSE_CM',
  BSE_FO = 'BSE_FO',
  BSE_CD = 'BSE_CD',
  BSE_CO = 'BSE_CO',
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
  HYPERVERGE = 'hyperverge',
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

export enum NomineeTitle {
  MR = 'Mr',
  MRS = 'Mrs',
  MISS = 'Miss',
  MS = 'Ms',
  MESSRS = 'M/S',
}

export enum IncomeProofDocumentType {
  BANK_STATEMENT = 'bank statement',
  FORM_16 = 'form 16',
  DP_HOLDING = 'dp holding',
  IT_RETURN = 'it return',
  SALARY_SLIP = 'salary slip',
  NET_WORTH_CERTIFICATE = 'net worth certificate',
}

/**
 * Error codes thrown by CKYC provider clients.
 * Vendors must use these codes when throwing a CKycError so the
 * orchestration layer can handle each case uniformly.
 */
export enum CKycErrorCode {
  /** PAN not found in the Central KYC registry — first-time investors commonly hit this */
  NO_RECORD = 'NO_RECORD',
  /** DOB provided by the user does not match the DOB on the CKYC registry entry for this PAN */
  PAN_DOB_MISMATCH = 'PAN_DOB_MISMATCH',
  /** OTP entered is incorrect; retry attempts still remaining */
  OTP_INVALID = 'OTP_INVALID',
  /** All OTP validation attempts exhausted — must restart from /api/v1/start */
  OTP_EXHAUSTED = 'OTP_EXHAUSTED',
}

/**
 * Error codes thrown by KRA provider clients.
 * Vendors must use these codes when throwing a KraError.
 */
export enum KraErrorCode {
  /** PAN not found in the KRA database (status.substring(1) === '05') */
  NO_RECORD = 'NO_RECORD',
  /** DOB does not match the KRA registry entry (error code WEBERR-012) */
  PAN_DOB_MISMATCH = 'PAN_DOB_MISMATCH',
  /** PAN explicitly rejected by KRA (hard rejection with a rejection error code) */
  KRA_REJECTED = 'KRA_REJECTED',
}

/**
 * First character of the 3-digit KRA status code ('XYZ').
 * 'X' identifies which KRA registrar database holds the record.
 * Mirrors Go's GetKRDepositoryByCode switch.
 */
export enum KraRegistrarCode {
  CVLKRA = '0',
  NDML = '1',
  DOTEX = '2',
  CAMS = '3',
  KARVY = '4',
  BSE = '5',
}

/**
 * KRA depository registrar names, derived from `KraRegistrarCode`.
 * Default / unknown code resolves to CVLKRA (same as Go).
 */
export enum KraDepository {
  CVLKRA = 'CVLKRA',
  NDML = 'NDML',
  DOTEX = 'DOTEX',
  CAMS = 'CAMS',
  KARVY = 'KARVY',
  BSE = 'BSE',
  UNKNOWN = 'UNKNOWN',
}
