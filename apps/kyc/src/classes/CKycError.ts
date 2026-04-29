import { CKycErrorCode } from '../enums/KYCEnums';

/**
 * Typed error thrown by CKYC provider clients.
 *
 * Vendors must throw this (not a plain Error) so the service layer can
 * distinguish expected CKYC outcomes from unexpected infrastructure failures:
 *
 *   throw new CKycError(CKycErrorCode.NO_RECORD);
 *   throw new CKycError(CKycErrorCode.PAN_DOB_MISMATCH);
 *
 * Any other thrown value (plain Error, Axios error, etc.) is treated as an
 * unexpected failure and propagated to the caller as a 500.
 */
export class CKycError extends Error {
  public readonly code: CKycErrorCode;

  constructor(code: CKycErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'CKycError';
    this.code = code;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, CKycError);
    }
  }
}
