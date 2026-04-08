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
