import type { CKycDownloadData } from '../types/ckyc.types';

export interface ICKycClient {
  /**
   * Fetch Central KYC data for a given PAN and date of birth.
   * Two-step flow: PAN status check → CKYC download.
   * @throws CKycError(CKycErrorCode.NO_RECORD)        if PAN has no CKYC registry entry
   * @throws CKycError(CKycErrorCode.PAN_DOB_MISMATCH) if DOB doesn't match the registry
   */
  getCKycData(applicationId: string, pan: string, dob: string): Promise<CKycDownloadData>;
}
