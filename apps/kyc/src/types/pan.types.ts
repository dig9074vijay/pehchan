/**
 * Normalised result returned by `IPanVerificationClient.verifyPan`.
 *
 * The two fields map directly to what every OPV provider exposes:
 *   - `isPanValid`       — PAN exists and is active in the NSDL/UTI database
 *   - `isAadhaarLinked`  — PAN is seeded / linked to an Aadhaar number
 *
 * `name` is the name as it appears in the income-tax database — useful for
 * pre-filling / validating against what the user supplied.
 *
 * Note: the Go handler currently ignores `isPanValid` failures (the
 * `&& false` guard), but the field is preserved here so that it can be
 * enforced in a future release without changing the return type.
 */
export interface PanVerificationResult {
  isPanValid: boolean;
  isAadhaarLinked: boolean;
  /** Name as returned by the OPV provider — may be empty if the provider omits it */
  name?: string;
}
