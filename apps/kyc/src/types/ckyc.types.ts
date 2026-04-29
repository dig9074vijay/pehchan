/**
 * CKYC Personal Details
 */
export interface CKycPersonalDetails {
  ckyc_no: string;
  type: string;
  kyc_type: string;
  prefix: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  maiden_prefix: string;
  maiden_first_name: string;
  maiden_middle_name: string;
  maiden_last_name: string;
  maiden_full_name: string;
  father_spouse_flag: string;
  father_prefix: string;
  father_first_name: string;
  father_middle_name: string;
  father_last_name: string;
  father_full_name: string;
  mother_prefix: string;
  mother_first_name: string;
  mother_middle_name: string;
  mother_last_name: string;
  mother_full_name: string;
  gender: string;
  dob: string;
  pan: string;
  perm_line1: string;
  perm_line2: string;
  perm_line3: string;
  perm_city: string;
  perm_dist: string;
  perm_state: string;
  perm_country: string;
  perm_pin: string;
  perm_corr_same_flag: string;
  corr_line1: string;
  corr_line2: string;
  corr_line3: string;
  corr_city: string;
  corr_dist: string;
  corr_state: string;
  corr_country: string;
  corr_pin: string;
  perm_poa: string;
  corr_poa: string;
  mobile_no: string;
  email: string;
  date: string;
  place: string;
}

/**
 * CKYC ID Details
 */
export interface CKycIDDetails {
  type: string;
  id_no: string;
  ver_status: string;
}

/**
 * CKYC Images
 */
export interface CKycImages {
  image_type: string;
  type: string;
  data: string;
}

/**
 * CKYC Download Data structure
 */
export interface CKycDownloadData {
  personal_details: CKycPersonalDetails;
  id_details: CKycIDDetails[];
  images: CKycImages[];
}

/**
 * CKYC Status Response structure
 */
export interface CKycStatusResponse {
  success: boolean;
  search_response?: {
    ckyc_number: string;
  };
}
