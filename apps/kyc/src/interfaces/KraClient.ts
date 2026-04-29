import type { KraKycData } from '../types/kra.types';

export interface IKraClient {
  /**
   * Fetch KRA (CVL-KRA) data for a given PAN and date of birth.
   * Two-step flow: PAN status inquiry → PAN details fetch.
   * @throws KraError(KraErrorCode.NO_RECORD)        if PAN not found in KRA database
   * @throws KraError(KraErrorCode.PAN_DOB_MISMATCH) if DOB doesn't match KRA registry
   * @throws KraError(KraErrorCode.KRA_REJECTED)     if KRA explicitly rejects the PAN
   */
  getKraData(applicationId: string, pan: string, dob: string): Promise<KraKycData>;
}
