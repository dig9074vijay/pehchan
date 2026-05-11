import { OnboardingStep } from '../enums/KYCEnums';

export const STEP_MAP: Record<string, number> = {
  [OnboardingStep.MOBILE_VERIFICATION]: 0,
  [OnboardingStep.EMAIL_VERIFICATION]: 1,
  [OnboardingStep.PAN_VERIFICATION]: 2,
  [OnboardingStep.AADHAAR_VERIFICATION]: 3,
  [OnboardingStep.PAN_IMAGE_UPLOAD]: 4,
  [OnboardingStep.PERSONAL_DETAILS]: 5,
  [OnboardingStep.BANK_DETAILS]: 6,
  [OnboardingStep.LIVELINESS_DETECTION]: 7,
  [OnboardingStep.DECLARATION]: 8,
  [OnboardingStep.SIGNATURE]: 9,
  [OnboardingStep.NOMINEE]: 10,
  [OnboardingStep.INCOME_PROOF]: 11,
  [OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS]: 12,
  [OnboardingStep.E_SIGN_COMPLETED]: 13,
  [OnboardingStep.VERIFICATION_PENDING]: 14,
  [OnboardingStep.VERIFIED]: 15,
  [OnboardingStep.RE_VERIFICATION]: 16,
  [OnboardingStep.MODIFICATION]: 17,
  [OnboardingStep.USER_SETUP]: 18,
  [OnboardingStep.COMPLETED]: 19,
};

export function validateStep(currentStep: string, requestedStep: OnboardingStep): { valid: boolean; error?: string } {
  const currentStepInt = STEP_MAP[currentStep];
  const requestedStepInt = STEP_MAP[requestedStep];

  if (currentStepInt === undefined) {
    return { valid: false, error: 'Invalid current step' };
  }

  if (requestedStepInt === undefined) {
    return { valid: false, error: 'Invalid requested step' };
  }

  if (requestedStepInt > currentStepInt + 1) {
    return { valid: false, error: 'Please complete previous steps' };
  }

  return { valid: true };
}

export function validateEmail(email: string): boolean {
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email);
}

export function validatePanNumber(pan: string): boolean {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  return panRegex.test(pan);
}

export function getCategoryFromPAN(pan: string): string {
  if (!validatePanNumber(pan)) {
    return 'Unknown';
  }

  const fourthChar = pan[3];
  const categoryMap: Record<string, string> = {
    P: 'Individual',
    C: 'Company',
    H: 'HUF',
    F: 'Firm',
    A: 'AOP',
    T: 'Trust',
    B: 'BOI',
    L: 'Local Authority',
    J: 'Artificial Judicial Person',
    G: 'Government',
  };

  return categoryMap[fourthChar] || 'Unknown';
}

export function parseDOB(dob: string): Date | null {
  // Support multiple formats: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD
  const formats = [
    /^(\d{2})-(\d{2})-(\d{4})$/, // DD-MM-YYYY
    /^(\d{2})\/(\d{2})\/(\d{4})$/, // DD/MM/YYYY
    /^(\d{4})-(\d{2})-(\d{2})$/, // YYYY-MM-DD
  ];

  for (const format of formats) {
    const match = dob.match(format);
    if (match) {
      if (format === formats[2]) {
        // YYYY-MM-DD
        return new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
      } else {
        // DD-MM-YYYY or DD/MM/YYYY
        return new Date(parseInt(match[3]), parseInt(match[2]) - 1, parseInt(match[1]));
      }
    }
  }

  return null;
}

export function isPersonAdult(dob: string): boolean {
  const birthDate = parseDOB(dob);
  if (!birthDate) {
    return false;
  }

  const today = new Date();
  const age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    return age - 1 >= 18;
  }

  return age >= 18;
}

export function maskPanNumber(pan: string): string {
  if (pan.length < 10) {
    return pan;
  }
  return `${pan.substring(0, 2)}XXXXXX${pan.substring(8)}`;
}

export function isEmailDomainAllowed(email: string): boolean {
  const temporaryDomains = ['tempmail.com', 'guerrillamail.com', '10minutemail.com', 'throwaway.email', 'mailinator.com', 'trashmail.com'];

  const domain = email.split('@')[1]?.toLowerCase();
  return !temporaryDomains.includes(domain);
}

export function calculateFuzzyMatch(str1: string, str2: string): number {
  console.log('>>>fuzzy', str1, str2);
  const clean1 = str1.toLowerCase().replace(/[^a-z]/g, '');
  const clean2 = str2.toLowerCase().replace(/[^a-z]/g, '');

  if (clean1 === clean2) return 1.0;

  const longer = clean1.length > clean2.length ? clean1 : clean2;
  const shorter = clean1.length > clean2.length ? clean2 : clean1;

  let matches = 0;
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) {
      matches++;
    }
  }

  return matches / longer.length;
}

export function validateIFSC(ifsc: string): boolean {
  const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
  return ifscRegex.test(ifsc);
}

export function formatDOB(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

export function generateApplicationId(): string {
  return `APP_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export const MAX_BANK_VERIFICATION_ATTEMPTS = 5;
export const MAX_ESIGN_ATTEMPTS = 3;
export const MIN_FACE_MATCH_SCORE = 0.75;
export const MIN_NAME_MATCH_SCORE = 0.5;
export const MAX_NOMINEES = 10;

const VALID_DOCUMENT_TYPES = ['PAN', 'Driving License', 'Passport', 'Aadhaar'] as const;
const NOMINEE_PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const AADHAAR_LAST4_REGEX = /^\d{4}$/;

export function validateDocumentType(documentType: string): boolean {
  return (VALID_DOCUMENT_TYPES as readonly string[]).includes(documentType);
}

export function validateDocumentNumber(documentType: string, documentNumber: string): { valid: boolean; error?: string } {
  switch (documentType) {
    case 'PAN':
      return NOMINEE_PAN_REGEX.test(documentNumber) ? { valid: true } : { valid: false, error: 'Invalid PAN card format' };
    case 'Aadhaar':
      return AADHAAR_LAST4_REGEX.test(documentNumber) ? { valid: true } : { valid: false, error: 'Aadhaar: provide last 4 digits only' };
    case 'Driving License':
    case 'Passport':
      return { valid: true };
    default:
      return { valid: false, error: 'Invalid identity document type' };
  }
}
