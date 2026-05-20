import type { CKycDownloadData } from '../types/ckyc.types';

/** Returned by initiateCKyc() — result of /api/v1/start */
export interface CKycInitiateResult {
  /** true = CKYC record found, OTP triggered; false = no record */
  found: boolean;
  /** Populated when found = true; pass to validateOtpAndDownload() */
  requestId?: string;
  /** Masked mobile message from HyperVerge, e.g. "OTP sent to XXXXXX1865" */
  message?: string;
}

export interface ICKycClient {
  /**
   * Calls /api/v1/start with PAN + mobileNo.
   * If a CKYC record is found the provider triggers an OTP and returns { found: true, requestId }.
   * If no record exists returns { found: false }.
   * @throws on auth (401) or server (500) errors
   */
  initiateCKyc(applicationId: string, pan: string, mobile: string): Promise<CKycInitiateResult>;

  /**
   * Calls /api/v1/validateOtpAndDownload with the requestId from initiateCKyc.
   * @throws CKycError(OTP_INVALID)   – wrong OTP, attemptsRemaining > 0
   * @throws CKycError(OTP_EXHAUSTED) – all attempts used, session terminated
   */
  validateOtpAndDownload(applicationId: string, requestId: string, otp: string): Promise<CKycDownloadData>;

  /** @deprecated Use initiateCKyc + validateOtpAndDownload instead */
  getCKycData(applicationId: string, pan: string, dob: string): Promise<CKycDownloadData>;
}
