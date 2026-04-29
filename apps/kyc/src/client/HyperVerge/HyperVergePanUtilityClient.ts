import { Service } from 'typedi';
import { BasePanUtilityClient, PanVerifyProviderConfig } from '../base/BasePanUtilityClient';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import { PAN_VERIFICATION_CONFIG } from '../../config/panVerificationConfig';
import type { PanVerificationResult } from '../../types/pan.types';

// ---------------------------------------------------------------------------
// HyperVerge NSDL PAN Direct API response shape
// ---------------------------------------------------------------------------

/**
 * `result.panStatus`     — descriptive string, e.g. 'Existing and Valid'
 * `result.name`          — match status for name ('Y'/'N'), NOT the actual name
 * `result.fathername`    — match status for father's name
 * `result.dob`           — match status for date of birth
 * `result.seedingStatus` — Aadhaar seeding status; 'Y' = linked
 */
interface HyperVergeNSDLPanResponse {
  status: 'success' | 'failure';
  statusCode: number;
  message?: string;
  result?: {
    pan?: string;
    panStatus?: string;
    name?: string;
    fathername?: string;
    dob?: string;
    seedingStatus?: string;
  };
  metaData?: {
    requestId?: string;
    transactionId?: string;
  };
}

/**
 * Response shape for https://ind-verify.hyperverge.co/api/getNameFromPAN
 * Note: statusCode is a string in this API ("200", "422", "400", "500").
 * Failures carry an `error` field, not `message`.
 */
interface HyperVergePanDetailsResponse {
  status: 'success' | 'failure';
  statusCode: string;
  result?: {
    name?: string;
  };
  error?: string;
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

@Service()
export class HyperVergePanUtilityClient extends BasePanUtilityClient {
  /**
   * IMPORTANT: only static, non-changing values here.
   * The axios instance is cached for the lifetime of this singleton.
   */
  protected config: PanVerifyProviderConfig = {
    name: 'HyperVerge',
    baseUrl: 'https://ind-engine.thomas.hyperverge.co',
    endPoints: {
      opv: '/v1/NSDLPanVerificationDirect',
      // Different base domain from the OPV API — full absolute URL so that
      // axios ignores the cached baseURL and hits this host directly.
      fetchPanDetails: 'https://ind-verify.hyperverge.co/api/getNameFromPAN',
    },
    headers: {
      appId: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_ID,
      appKey: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_SECRET,
      'Content-Type': 'application/json',
    },
    logPrefix: 'HyperVergePanUtilityClient',
  };

  protected buildVerifyPanRequest(
    request: HttpRequest,
    applicationId: string,
    pan: string,
    name: string,
    fatherName: string,
    dob: string
  ): HttpRequest {
    request.method = HttpMethod.POST;
    request.headers = { ...request.headers, transactionId: applicationId };
    request.data = { pan, name, fatherName, dob };
    return request;
  }

  protected parseVerifyPanResponse(data: unknown): PanVerificationResult {
    const res = data as HyperVergeNSDLPanResponse;

    if (res.status !== 'success' || !res.result) {
      throw new Error(`HyperVerge NSDL PAN request failed (${res.statusCode}): ${res.message ?? 'unknown error'}`);
    }

    return {
      // panStatus is a descriptive string, e.g. "Existing and Valid"
      isPanValid: typeof res.result.panStatus === 'string' && res.result.panStatus.includes('Valid'),
      // seedingStatus 'Y' = Aadhaar linked per NSDL convention
      isAadhaarLinked: res.result.seedingStatus === 'Y',
    };
  }

  protected buildGetFullNameRequest(request: HttpRequest, applicationId: string, pan: string): HttpRequest {
    request.method = HttpMethod.POST;
    request.headers = { ...request.headers, transactionId: applicationId };
    request.data = { pan };
    return request;
  }

  protected parseGetFullNameResponse(data: unknown): string {
    const res = data as HyperVergePanDetailsResponse;

    if (res.status !== 'success' || !res.result) {
      throw new Error(`HyperVerge getNameFromPAN failed (${res.statusCode}): ${res.error ?? 'unknown error'}`);
    }

    return res.result.name ?? '';
  }
}
