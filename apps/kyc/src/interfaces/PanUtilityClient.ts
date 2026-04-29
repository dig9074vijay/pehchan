import type { PanVerificationResult } from '../types/pan.types';

export interface IPanUtilityClient {
  /**
   * Verify a PAN via OPV (Online PAN Verification).
   * Returns PAN validity + Aadhaar seeding status in a single call.
   * @throws Error on infrastructure failure (HTTP error, parse failure, etc.)
   */
  verifyPan(applicationId: string, pan: string, name: string, fatherName: string, dob: string): Promise<PanVerificationResult>;

  /**
   * Fetch the full name associated with a PAN from the provider.
   * Returns the full name string, or an empty string if not found.
   * @throws Error on infrastructure failure (HTTP error, parse failure, etc.)
   */
  getFullNameFromPan(applicationId: string, pan: string): Promise<string>;
}
