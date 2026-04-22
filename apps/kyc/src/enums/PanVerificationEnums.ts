/**
 * Enums for PAN Verification
 * Centralized enum definitions for type safety and consistency
 */

/**
 * User consent for PAN verification
 */
export enum ConsentType {
  YES = 'Y',
  NO = 'N',
}

/**
 * PAN verification providers
 */
export enum PanVerificationProvider {
  DECENTRO = 'decentro',
  PROTEAN = 'protean',
  SETU = 'setu',
}

/**
 * Verification status
 */
export enum VerificationStatus {
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  NOT_SUPPORTED = 'NOT_SUPPORTED',
  CONSENT_REQUIRED = 'CONSENT_REQUIRED',
}

/**
 * Aadhaar seeding status with PAN
 */
export enum AadhaarSeedingStatus {
  YES = 'Y',
  NO = 'N',
  UNKNOWN = 'U',
}

/**
 * PAN status
 */
export enum PanStatus {
  VALID = 'VALID',
  INVALID = 'INVALID',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DEACTIVATED = 'DEACTIVATED',
}

/**
 * Response codes for PAN verification
 */
export enum PanVerificationResponseCode {
  SUCCESS = 'S00000',
  CONSENT_REQUIRED = 'CONSENT_REQUIRED',
  INVALID_PAN = 'INVALID_PAN',
  API_ERROR = 'API_ERROR',
  TIMEOUT = 'TIMEOUT',
}
