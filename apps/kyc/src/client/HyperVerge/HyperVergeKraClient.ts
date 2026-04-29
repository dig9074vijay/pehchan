import { Service } from 'typedi';
import { BaseKraClient, KraProviderConfig } from '../base/BaseKraClient';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import { PAN_VERIFICATION_CONFIG } from '../../config/panVerificationConfig';
import type { KraPanInquiryData, KraKycData } from '../../types/kra.types';

// ---------------------------------------------------------------------------
// HyperVerge CVL KRA Search and Verify API response shapes
// Ref: https://ind-engine.thomas.hyperverge.co/v1/CVLSearchAndVerify
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// HyperVerge CVL KRA Download API response shapes
// Ref: https://ind-engine.thomas.hyperverge.co/v1/CVLKRADownload
// ---------------------------------------------------------------------------

interface HyperVergeKraDownloadKycData {
  appPanNo?: string;
  appName?: string;
  appFName?: string; // father's name
  appGen?: string; // gender
  appDobDt?: string; // date of birth DD-MM-YYYY
  appStatus?: string; // application status code
  appStatusdt?: string;
  appErrorDesc?: string;
  appKycMode?: string;
  appNationality?: string;
  appResStatus?: string;
  appMobNo?: string;
  appEmail?: string;
  // correspondence address
  appCorAdd1?: string;
  appCorAdd2?: string;
  appCorAdd3?: string;
  appCorCity?: string;
  appCorPincd?: string;
  appCorState?: string;
  appCorCtry?: string;
  // permanent address
  appPerAdd1?: string;
  appPerAdd2?: string;
  appPerAdd3?: string;
  appPerCity?: string;
  appPerPincd?: string;
  appPerState?: string;
  appPerCtry?: string;
  appKraInfo?: string;
  appIopFlg?: string;
}

interface HyperVergeKraDownloadResponse {
  status: 'success' | 'failure';
  statusCode: number | string;
  message?: string;
  result?: {
    kycData?: HyperVergeKraDownloadKycData;
    appPanSumm?: {
      appReqDate?: string;
      appResponseDate?: string;
      appTotalRec?: string;
    };
  };
  metaData?: {
    requestId?: string;
    transactionId?: string;
  };
}

interface HyperVergeKraAppPanInq {
  appPanNo?: string;
  /** Full name of the PAN holder */
  appName?: string;
  /**
   * 3-digit KYC status code 'XYZ':
   *   X  = depository (0=CVLKRA, 1=NDML, 2=DOTEX, 3=CAMS, 4=KARVY)
   *   YZ = status descriptor (e.g. '07'=KRA Validated, '05'=Not Available, '02'=KRA Verified)
   * Special: '999' = Invalid PAN format, '888' = Not Checked with Multiple KRA
   */
  appStatus?: string;
  appStatusDesc?: string;
  appStatusdt?: string;
  appEntrydt?: string;
  appModdt?: string;
  appStatusDelta?: string;
  appUpdtStatus?: string;
  appUpdtStatusKra?: string;
  appStatusUpdtDesc?: string;
  appHoldDeactiveRmks?: string;
  appUpdtRmks?: string;
  appKycMode?: string;
  appIpvFlag?: string;
  appUboFlag?: string;
  appPerAddProof?: string;
  appCorAddProof?: string;
  appStatusKra?: string;
}

interface HyperVergeKraCVLResponse {
  status: 'success' | 'failure';
  /** 200 (number) on success; string status code on failure */
  statusCode: number | string;
  message?: string;
  result?: {
    CVLSearchAndVerifyResponse?: {
      appPanInq?: HyperVergeKraAppPanInq;
      appPanSumm?: {
        batchId?: string;
        appResponseDate?: string;
        appTotalRec?: string;
      };
    };
    appUpdtflg?: string;
  };
  metaData?: {
    requestId?: string;
    transactionId?: string;
  };
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

@Service()
export class HyperVergeKraClient extends BaseKraClient {
  /**
   * IMPORTANT: only static, non-changing values here.
   * The axios instance is cached for the lifetime of this singleton.
   *
   * CVLSearchAndVerify is a single endpoint — both panStatus and panDetails
   * point to the same path. Step 1 extracts appStatus for depository resolution;
   * step 2 maps the full appPanInq to KraKycData.
   */
  protected config: KraProviderConfig = {
    name: 'HyperVerge',
    baseUrl: 'https://ind-engine.thomas.hyperverge.co',
    endPoints: {
      panStatus: '/v1/CVLSearchAndVerify',
      panDetails: '/v1/CVLKRADownload',
    },
    headers: {
      appId: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_ID,
      appKey: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_SECRET,
      'content-type': 'application/json',
    },
    logPrefix: 'HyperVergeKraClient',
  };

  protected buildGetKraPanStatusRequest(request: HttpRequest, applicationId: string, pan: string, _dob: string): HttpRequest {
    // transactionId is per-user — set as header, not in static config
    request.headers = { ...request.headers, transactionId: applicationId };
    request.method = HttpMethod.POST;
    request.data = { appPanNo: pan };
    return request;
  }

  protected buildGetKraDetailsRequest(
    request: HttpRequest,
    applicationId: string,
    pan: string,
    dob: string,
    depository: string
  ): HttpRequest {
    // CVLKRADownload expects DD-MM-YYYY; dob arrives as DD/MM/YYYY from the service
    const dateOfBirth = dob.replace(/\//g, '-');
    request.headers = { ...request.headers, transactionId: applicationId };
    request.method = HttpMethod.POST;
    request.data = {
      pan,
      dateOfBirth,
      KRAType: depository, // KraDepository enum values match API strings: 'CVLKRA','NDML','DOTEX','CAMS','KARVY'
      fetchType: 'E', // E = data only (no images)
    };
    return request;
  }

  protected parseGetKraPanStatusResponse(data: unknown): KraPanInquiryData {
    const res = data as HyperVergeKraCVLResponse;

    if (res.status !== 'success') {
      // 400 = invalid PAN format, 401 = bad credentials
      if (String(res.statusCode) === '400') return { status: '' };
      throw new Error(`[HyperVergeKraClient] KRA status check failed (${res.statusCode}): ${res.message ?? 'unknown error'}`);
    }

    const appStatus = res.result?.CVLSearchAndVerifyResponse?.appPanInq?.appStatus ?? '';

    // 999 = invalid PAN format from KRA; treat as no record
    if (appStatus === '999' || appStatus === '888') return { status: '' };

    return { status: appStatus };
  }

  protected parseGetKraDetailsResponse(data: unknown): KraKycData {
    const res = data as HyperVergeKraDownloadResponse;

    if (res.status !== 'success' || !res.result?.kycData) {
      const msg = res.message ?? 'unknown error';
      // 400-level: invalid input variants — surface as no-record so the service can handle gracefully
      if (String(res.statusCode) === '400') {
        return { errorCode: String(res.statusCode), errorDescription: msg, status: '' };
      }
      throw new Error(`[HyperVergeKraClient] KRA download failed (${res.statusCode}): ${msg}`);
    }

    const k = res.result.kycData;

    return {
      errorCode: '',
      errorDescription: k.appErrorDesc ?? '',
      status: k.appStatus ?? '',
      name: k.appName || undefined,
      fatherName: k.appFName || undefined,
      dateOfBirth: k.appDobDt || undefined,
      gender: k.appGen || undefined,
      address: {
        line1: k.appCorAdd1 ?? '',
        line2: k.appCorAdd2 ?? '',
        line3: k.appCorAdd3 ?? '',
        city: k.appCorCity ?? '',
        state: k.appCorState ?? '',
        country: k.appCorCtry ?? '',
        pincode: k.appCorPincd ?? '',
      },
    };
  }
}
