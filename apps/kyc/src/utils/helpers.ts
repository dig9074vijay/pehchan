import { ulid } from 'ulid';

export function generateRandomId(): string {
  return ulid();
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * List of temporary email domain patterns to block
 */
const TEMPORARY_EMAIL_DOMAINS = [
  'tempmail',
  'throwaway',
  'guerrillamail',
  'mailinator',
  '10minutemail',
  'fakeinbox',
  'yopmail',
  'trashmail',
  'getnada',
  'temp-mail',
  'disposable',
  'maildrop',
  'mintemail',
  'sharklasers',
];

/**
 * Check if email domain is allowed (not a temporary email service)
 */
export function isEmailDomainAllowed(email: string): boolean {
  const domain = email.toLowerCase().split('@')[1];
  if (!domain) {
    return false;
  }
  // Check if domain contains any temporary email patterns
  return !TEMPORARY_EMAIL_DOMAINS.some((tempDomain) => domain.includes(tempDomain));
}

/**
 * Validate PAN number format
 * Format: AAAAA9999A
 * First 5 characters: Alphabets
 * Next 4 characters: Numbers
 * Last character: Alphabet
 */
export function validatePanNumber(pan: string): boolean {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
  return panRegex.test(pan);
}

/**
 * Mask PAN number for logging (show only last 4 characters)
 */
export function maskPanNumber(pan: string): string {
  if (!pan || pan.length < 4) {
    return '****';
  }
  return 'XXXXX' + pan.slice(-4);
}

/**
 * Check if person is an adult (18+ years)
 * @param dob Date of birth in DD/MM/YYYY format
 */
export function isPersonAdult(dob: string): boolean {
  try {
    // Parse date in DD/MM/YYYY format
    const [day, month, year] = dob.split('/').map(Number);
    const birthDate = new Date(year, month - 1, day);

    if (isNaN(birthDate.getTime())) {
      return false;
    }

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return age >= 18;
  } catch {
    return false;
  }
}

/**
 * Parse date string in DD/MM/YYYY format to Date object
 */
export function parseDOB(dob: string): Date | null {
  try {
    const [day, month, year] = dob.split('/').map(Number);
    const date = new Date(year, month - 1, day);
    return isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
}

/**
 * Get category from PAN number
 * Fourth character of PAN indicates the category:
 * P - Individual
 * C - Company
 * H - HUF (Hindu Undivided Family)
 * F - Firm
 * A - AOP (Association of Persons)
 * T - Trust
 * B - BOI (Body of Individuals)
 * L - Local Authority
 * J - Artificial Juridical Person
 * G - Government
 */
export function getCategoryFromPAN(pan: string): string {
  if (!pan || pan.length < 4) {
    return 'UNKNOWN';
  }

  const categoryChar = pan.charAt(3).toUpperCase();
  const categoryMap: { [key: string]: string } = {
    P: 'INDIVIDUAL',
    C: 'COMPANY',
    H: 'HUF',
    F: 'FIRM',
    A: 'AOP',
    T: 'TRUST',
    B: 'BOI',
    L: 'LOCAL_AUTHORITY',
    J: 'ARTIFICIAL_JURIDICAL_PERSON',
    G: 'GOVERNMENT',
  };

  return categoryMap[categoryChar] || 'UNKNOWN';
}
