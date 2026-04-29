/**
 * Response from the KRA PAN status inquiry (step 1).
 * `status` is the raw 3-character KRA status code 'XYZ' where:
 *   - X = registrar code (see `KraRegistrarCode`): '0'=CVLKRA, '1'=NDML, '2'=DOTEX, '3'=CAMS, '4'=KARVY, '5'=BSE
 *   - YZ = record status descriptor (e.g. '05' = not found in database)
 */
export interface KraPanInquiryData {
  status: string;
}

/**
 * Full KYC data returned by the KRA PAN details fetch (step 2).
 * Fields mirror the CVL-KRA SOAP response mapped to camelCase.
 */
export interface KraKycData {
  /** Non-empty string signals a provider-level error (e.g. 'WEBERR-012') */
  errorCode: string;
  /** Human-readable description of errorCode */
  errorDescription: string;
  /**
   * KRA status code.
   * Empty string → KRA has no data for this PAN.
   * status.substring(1) === '05' → PAN not in KRA database (NO_RECORD).
   */
  status: string;
  name?: string;
  fatherName?: string;
  motherName?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: {
    line1?: string;
    line2?: string;
    line3?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
  };
}
