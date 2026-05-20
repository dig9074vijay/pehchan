import { Service } from 'typedi';
import { BaseCKycClient, CKycProviderConfig } from '../base/BaseCKycClient';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import { CKycErrorCode } from '../../enums/KYCEnums';
import { CKycError } from '../../classes/CKycError';
import { PAN_VERIFICATION_CONFIG } from '../../config/panVerificationConfig';
import type { CKycDownloadData, CKycStatusResponse } from '../../types/ckyc.types';
import type { CKycInitiateResult } from '../../interfaces/CKycClient';

// ---------------------------------------------------------------------------
// HyperVerge raw CKYC API response shapes
// ---------------------------------------------------------------------------

interface HyperVergeCKycIdListItem {
  STATUS: number;
  TYPE: string;
}

/** Flat result shape returned by /api/v1/start (CERSAI search response) */
interface HyperVergeCKycStatusResult {
  ckycNo?: string;
  ckycRefNo?: string;
  constitutionType?: string;
  accountType?: string;
  preFix?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  fullName?: string;
  gender?: string;
  dob?: string;
  age?: string;
  kycDate?: string;
  updatedDate?: string;
  idList?: HyperVergeCKycIdListItem[];
  pan?: string;
  aadhaar?: string;
  formSixty?: string;
}

interface HyperVergeCKycStatusResponse {
  status: 'success' | 'failure';
  statusCode: string;
  message?: string;
  result?: HyperVergeCKycStatusResult;
}

interface HyperVergeCKycIdListItem {
  STATUS: number;
  TYPE: string;
}

/** Flat result shape returned by /api/v1/download */
interface HyperVergeCKycDownloadResult {
  constitutionType?: string;
  accountType?: string;
  ckycNo?: string;
  ckycRefNo?: string;
  preFix?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  fullName?: string;
  fatherOrSpouse?: string;
  fatherPrefix?: string;
  fatherFname?: string;
  fatherMname?: string;
  fatherLname?: string;
  fatherFullName?: string;
  motherPrefix?: string;
  motherFname?: string;
  motherMname?: string;
  motherLname?: string;
  motherFullName?: string;
  gender?: string;
  dob?: string;
  age?: string;
  address1?: string;
  address2?: string;
  address3?: string;
  city?: string;
  district?: string;
  state?: string;
  country?: string;
  pincode?: string;
  permAndCorresAddSame?: string;
  corresAddress1?: string;
  corresAddress2?: string;
  corresAddress3?: string;
  corresCity?: string;
  corresDist?: string;
  corresState?: string;
  corresCountry?: string;
  corresPin?: string;
  resiStdCode?: string;
  resiTelNo?: string;
  mobileCode?: string;
  mobileNumber?: string;
  email?: string;
  decDate?: string;
  decPlace?: string;
  kycDate?: string;
  updatedDate?: string;
  idList?: HyperVergeCKycIdListItem[];
  corresPoa?: string;
  poa?: string;
  DocSub?: string;
  kycName?: string;
  kycDesignation?: string;
  kycBranch?: string;
  kycEmpCode?: string;
  orgName?: string;
  orgCode?: string;
  officeStdCode?: string;
  officeTelNo?: string;
  numIdentity?: string;
  numRelated?: string;
  numImages?: string;
  aadhaar?: string;
  pan?: string;
  formSixty?: string;
  imageDetails?: unknown[];
  disabilityFlag?: boolean;
  disabilityType?: number;
  disabilityPercentage?: number;
  disabilityUuidNum?: string;
  downloadCount?: string;
  updateCount?: string;
  residentialStatus?: string;
  foreignNationalId?: string;
}

interface HyperVergeCKycDownloadResponse {
  status: 'success' | 'failure';
  statusCode: string;
  message?: string;
  result?: HyperVergeCKycDownloadResult;
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

@Service()
export class HyperVergeCKycClient extends BaseCKycClient {
  /**
   * IMPORTANT: only static, non-changing values here.
   * The axios instance is cached for the lifetime of this singleton.
   */
  protected config: CKycProviderConfig = {
    name: 'HyperVerge',
    baseUrl: 'http://localhost:8080',
    endPoints: {
      checkStatus: '/api/v1/start',
      download: '/api/v1/validateOtpAndDownload',
      validateOtp: '/api/v1/validateOtpAndDownload',
    },
    headers: {
      appId: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_ID,
      appKey: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_SECRET,
      'content-type': 'application/json',
    },
    logPrefix: 'HyperVergeCKycClient',
  };

  protected buildCheckCKycStatusRequest(request: HttpRequest, applicationId: string, pan: string): HttpRequest {
    request.headers = { ...request.headers, transactionId: applicationId };
    request.method = HttpMethod.POST;
    request.data = {
      idNo: pan,
      idType: 'C',
      entityType: 'individual',
      returnOnlySearchResponse: 'yes',
      returnckycRefNo: 'yes',
      outputImageType: 'base64',
    };
    return request;
  }

  // ---------------------------------------------------------------------------
  // New two-step flow
  // ---------------------------------------------------------------------------

  protected buildInitiateCKycRequest(request: HttpRequest, applicationId: string, pan: string, mobile: string): HttpRequest {
    request.headers = { ...request.headers, transactionId: applicationId };
    request.method = HttpMethod.POST;
    request.data = {
      idNo: pan,
      idType: 'C', // C = PAN
      entityType: 'individual',
      mobileNo: mobile,
      returnOnlySearchResponse: 'no',
      returnckycRefNo: 'yes',
      outputImageType: 'base64',
    };
    return request;
  }

  protected parseInitiateCKycResponse(data: unknown): CKycInitiateResult {
    const res = data as HyperVergeCKycStatusResponse;

    // 404 — no CKYC record for this PAN
    if (res.statusCode === '404') return { found: false };

    if (res.status !== 'success') {
      // Auth / server error — surface as thrown error
      const errMsg = (res as any)?.error?.message ?? res.message ?? 'unknown error';
      throw new Error(`[HyperVergeCKycClient] initiateCKyc failed (${res.statusCode}): ${errMsg}`);
    }

    // Success — OTP was triggered; result contains requestId
    const requestId = (res.result as any)?.requestId as string | undefined;
    const message = (res.result as any)?.message as string | undefined;

    if (!requestId) {
      throw new Error(`[HyperVergeCKycClient] initiateCKyc: success but no requestId in response`);
    }

    return { found: true, requestId, message };
  }

  protected buildValidateOtpRequest(request: HttpRequest, applicationId: string, requestId: string, otp: string): HttpRequest {
    request.headers = { ...request.headers, transactionId: applicationId };
    request.method = HttpMethod.POST;
    request.data = {
      otp,
      requestId,
      entityType: 'individual',
      outputImageType: 'base64',
      returnRecordCountDetails: 'yes',
      returnckycRefNo: 'yes',
      returnResidentialStatus: 'yes',
    };
    return request;
  }

  protected buildDownloadCKycDataRequest(request: HttpRequest, applicationId: string, ckycId: string, dob: string): HttpRequest {
    // TODO: HyperVerge download uses OTP-based flow, not DOB.
    // Actual request body should be:
    //   { otp, requestId (= ckycRefNo from /api/v1/start), entityType: 'individual',
    //     outputImageType: 'base64', returnRecordCountDetails: 'yes',
    //     returnckycRefNo: 'yes', returnResidentialStatus: 'yes' }
    // The base class signature and ICKycClient interface need to be updated to pass
    // otp + requestId instead of dob. Placeholder body used until that is wired up.
    request.headers = { ...request.headers, transactionId: applicationId };
    request.method = HttpMethod.POST;
    request.data = {
      requestId: ckycId,
      otp: dob, // placeholder — dob slot is being (mis)used for otp until signature is updated
      entityType: 'individual',
      outputImageType: 'base64',
      returnRecordCountDetails: 'yes',
      returnckycRefNo: 'yes',
      returnResidentialStatus: 'yes',
    };
    return request;
  }

  protected parseCheckCKycStatusResponse(data: unknown): CKycStatusResponse {
    const res = data as HyperVergeCKycStatusResponse;

    // 404 — no CKYC record for this PAN
    if (res.statusCode === '404') return { success: false };

    if (res.status !== 'success' || !res.result?.ckycNo) {
      throw new Error(`[HyperVergeCKycClient] CKYC status check failed (${res.statusCode}): ${res.message ?? 'unknown error'}`);
    }

    return { success: true, search_response: { ckyc_number: res.result.ckycNo } };
  }

  protected parseDownloadCKycDataResponse(data: unknown): CKycDownloadData {
    const res = data as HyperVergeCKycDownloadResponse;

    if (res.status !== 'success' || !res.result) {
      // Error message lives in res.error.message per the HyperVerge API spec
      const msg = (res as any)?.error?.message ?? res.message ?? '';
      if (res.statusCode === '404') {
        if (msg.includes('unsuccessful') || msg.includes('exhausted')) {
          throw new CKycError(CKycErrorCode.OTP_EXHAUSTED, msg);
        }
        throw new CKycError(CKycErrorCode.OTP_INVALID, msg);
      }
      throw new Error(`[HyperVergeCKycClient] CKYC download failed (${res.statusCode}): ${msg || 'unknown error'}`);
    }

    const r = res.result;

    return {
      personal_details: {
        ckyc_no: r.ckycNo ?? '',
        type: r.constitutionType ?? '',
        kyc_type: r.accountType ?? '',
        prefix: r.preFix ?? '',
        first_name: r.firstName ?? '',
        middle_name: r.middleName ?? '',
        last_name: r.lastName ?? '',
        full_name: r.fullName ?? '',
        maiden_prefix: '',
        maiden_first_name: '',
        maiden_middle_name: '',
        maiden_last_name: '',
        maiden_full_name: '',
        father_spouse_flag: r.fatherOrSpouse ?? '',
        father_prefix: r.fatherPrefix ?? '',
        father_first_name: r.fatherFname ?? '',
        father_middle_name: r.fatherMname ?? '',
        father_last_name: r.fatherLname ?? '',
        father_full_name: r.fatherFullName ?? '',
        mother_prefix: r.motherPrefix ?? '',
        mother_first_name: r.motherFname ?? '',
        mother_middle_name: r.motherMname ?? '',
        mother_last_name: r.motherLname ?? '',
        mother_full_name: r.motherFullName ?? '',
        gender: r.gender ?? '',
        dob: r.dob ?? '',
        pan: r.pan ?? '',
        perm_line1: r.address1 ?? '',
        perm_line2: r.address2 ?? '',
        perm_line3: r.address3 ?? '',
        perm_city: r.city ?? '',
        perm_dist: r.district ?? '',
        perm_state: r.state ?? '',
        perm_country: r.country ?? '',
        perm_pin: r.pincode ?? '',
        perm_corr_same_flag: r.permAndCorresAddSame ?? '',
        corr_line1: r.corresAddress1 ?? '',
        corr_line2: r.corresAddress2 ?? '',
        corr_line3: r.corresAddress3 ?? '',
        corr_city: r.corresCity ?? '',
        corr_dist: r.corresDist ?? '',
        corr_state: r.corresState ?? '',
        corr_country: r.corresCountry ?? '',
        corr_pin: r.corresPin ?? '',
        perm_poa: r.poa ?? '',
        corr_poa: r.corresPoa ?? '',
        mobile_no: r.mobileNumber ?? '',
        email: r.email ?? '',
        date: r.decDate ?? '',
        place: r.decPlace ?? '',
      },
      id_details: (r.idList ?? []).map((id) => ({
        type: id.TYPE ?? '',
        id_no: '',
        ver_status: String(id.STATUS ?? ''),
      })),
      images: [],
    };
  }
}
