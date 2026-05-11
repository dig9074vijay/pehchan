// ---------------------------------------------------------------------------
// Digilocker Address Fetch — domain types shared by interface + implementation
// ---------------------------------------------------------------------------

/**
 * Parameters for initiating the Digilocker authentication flow.
 */
export interface DigilockerStartRequest {
  /** Unique reference ID for this Digilocker session (e.g. "ref_digilocker_<applicationId>") */
  referenceId: string;
  /** URL to redirect the user to after completing Digilocker authentication */
  redirectURL: string;
  /** Whether to use a custom authentication flow ("yes" | "no") */
  useCustomAuthFlow?: 'yes' | 'no';
  /** Whether to use pin-less authentication ("yes" | "no") */
  usePinlessAuth?: 'yes' | 'no';
  /** Digilocker flow type ("signin" | "signup") */
  flow?: 'signin' | 'signup';
}

/**
 * Result returned after successfully initiating the Digilocker flow.
 */
export interface DigilockerStartResult {
  /** Digilocker OAuth URL to redirect the user to */
  url: string;
}

/**
 * Parameters for fetching Aadhaar details after the user has completed
 * the Digilocker authentication flow.
 */
export interface DigilockerAadhaarDetailsRequest {
  /** The same reference ID used in the start call */
  referenceId: string;
  /** Whether to include the Aadhaar PDF file in the response ("yes" | "no") */
  aadhaarFile?: 'yes' | 'no';
}

/**
 * Aadhaar details returned by the Digilocker eAadhaar Details API.
 */
export interface AadhaarAddressDetails {
  /** Full name of the Aadhaar holder */
  name: string;
  /** Date of birth in DD-MM-YYYY format */
  dob: string;
  /** Full address string as present in Aadhaar */
  address: string;
  /** Masked Aadhaar number (e.g. "xxxxxxxx2998") */
  maskedAadhaarNumber: string;
  /** Base64-encoded photo of the Aadhaar holder */
  photo: string;
  /** Signed URL to the Aadhaar PDF file (valid for 15 minutes) */
  aadhaarFile?: string;
  /** Signed URL to the Aadhaar XML file (valid for 15 minutes) */
  xmlAadhaarFile?: string;
}
