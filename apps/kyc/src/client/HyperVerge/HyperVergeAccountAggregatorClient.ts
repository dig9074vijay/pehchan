import { Service } from 'typedi';
import { BaseAccountAggregatorClient, AccountAggregatorProviderConfig } from '../base/BaseAccountAggregatorClient';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import { ACCOUNT_AGGREGATOR_CONFIG } from '../../config/accountAggregatorConfig';
import type {
  AccountAggregatorConsentResult,
  AccountAggregatorFIResult,
  AccountAggregatorFIStatusResult,
  AccountAggregatorFIDataResult,
} from '../../types/accountAggregator.types';

// ---------------------------------------------------------------------------
// Shared header shape (used across all HyperVerge AA API responses)
// ---------------------------------------------------------------------------

interface HyperVergeFIResponseHeader {
  rid: string;
  ts: string;
  channelId: string;
}

// ---------------------------------------------------------------------------
// HyperVerge Account Aggregator — Create Consent API response shape
// https://ind-engine.thomas.hyperverge.co/v1/AAConsentRequest
// ---------------------------------------------------------------------------

interface HyperVergeAAUserLogin {
  statusCode: number;
  response: {
    header: HyperVergeFIResponseHeader;
    body: {
      token: string;
    };
  };
}

interface HyperVergeAAConsentRequestPlusBody {
  encryptedRequest: string;
  requestDate: string;
  encryptedFiuId: string;
  ConsentHandle: string;
  url: string;
}

interface HyperVergeAAConsentRequestPlus {
  statusCode: number;
  response: {
    header: HyperVergeFIResponseHeader;
    body: HyperVergeAAConsentRequestPlusBody;
  };
}

interface HyperVergeConsentResponse {
  statusCode: number;
  status: string;
  AAUserLogin?: HyperVergeAAUserLogin;
  AAConsentRequestPlus?: HyperVergeAAConsentRequestPlus;
}

// ---------------------------------------------------------------------------
// HyperVerge Account Aggregator — FI Request API response shape
// https://ind-engine.thomas.hyperverge.co/v1/AAFIRequest
// ---------------------------------------------------------------------------

interface HyperVergeAAFIRequest {
  statusCode: string;
  response: {
    header: HyperVergeFIResponseHeader;
    body: {
      ver: string;
      timestamp: string;
      txnid: string;
      consentId: string;
      sessionId: string;
      consentHandleId: string;
    };
  };
}

interface HyperVergeAAConsentStatus {
  statusCode: string;
  response: {
    header: HyperVergeFIResponseHeader;
    body: {
      consentStatus: string;
      consentId: string;
    };
  };
}

interface HyperVergeFIResponse {
  status: string;
  statusCode: string;
  metaData?: { requestId: string };
  result?: {
    consentStatus: string;
    AAConsentStatus?: HyperVergeAAConsentStatus;
    AAFIRequest?: HyperVergeAAFIRequest;
  };
}

// ---------------------------------------------------------------------------
// HyperVerge Account Aggregator — FI Status API response shape
// https://ind-engine.thomas.hyperverge.co/v1/AAFIStatus
// ---------------------------------------------------------------------------

interface HyperVergeFIStatusResponse {
  status: string;
  statusCode: string;
  metaData?: { requestId: string };
  result?: {
    details?: {
      header?: HyperVergeFIResponseHeader;
      body?: {
        fiRequestStatus: string;
        accounts?: Array<{ linkRefNumber: string; status: string }>;
      };
    };
  };
}

// ---------------------------------------------------------------------------
// HyperVerge Account Aggregator — FI Data API response shape
// https://ind-engine.thomas.hyperverge.co/v1/AAFIData
// ---------------------------------------------------------------------------

interface HyperVergeFIDataResponse {
  status: string;
  statusCode: string;
  metaData?: { requestId: string };
  result?: {
    details?: {
      header?: HyperVergeFIResponseHeader;
      body?: {
        accounts?: Array<{
          linkRefNumber: string;
          status: string;
          data?: Record<string, unknown>;
        }>;
      };
    };
  };
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

@Service()
export class HyperVergeAccountAggregatorClient extends BaseAccountAggregatorClient {
  /**
   * IMPORTANT: only static, non-changing values here.
   * The axios instance is cached for the lifetime of this singleton.
   */
  protected config: AccountAggregatorProviderConfig = {
    name: 'HyperVerge',
    baseUrl: ACCOUNT_AGGREGATOR_CONFIG.HYPERVERGE.BASE_URL,
    endPoints: {
      createConsent: '/v1/AAConsentRequest',
      fiRequest: '/v1/AAFIRequest',
      fiStatus: '/v1/AAFIStatus',
      fiData: '/v1/AAFIData',
    },
    headers: {
      appId: ACCOUNT_AGGREGATOR_CONFIG.HYPERVERGE.CLIENT_ID,
      appKey: ACCOUNT_AGGREGATOR_CONFIG.HYPERVERGE.CLIENT_SECRET,
      'Content-Type': 'application/json',
    },
    logPrefix: 'HyperVergeAccountAggregatorClient',
  };

  protected buildCreateConsentRequest(request: HttpRequest, phone: string, applicationId: string): HttpRequest {
    request.method = HttpMethod.POST;
    request.headers = {
      ...request.headers,
      transactionId: applicationId,
    };
    request.data = {
      redirectUrl: ACCOUNT_AGGREGATOR_CONFIG.HYPERVERGE.REDIRECT_URL,
      custId: phone,
    };
    return request;
  }

  protected parseCreateConsentResponse(data: unknown): AccountAggregatorConsentResult {
    const res = data as HyperVergeConsentResponse;

    if (res.status !== 'success' || !res.AAConsentRequestPlus?.response?.body?.url) {
      throw new Error(`HyperVerge consent creation failed (${res.statusCode}): ${JSON.stringify(res)}`);
    }

    const { url } = res.AAConsentRequestPlus.response.body;

    return {
      url,
      metadata: {
        AAUserLogin: res.AAUserLogin,
        AAConsentRequestPlus: res.AAConsentRequestPlus,
      },
    };
  }

  protected buildFIRequest(
    request: HttpRequest,
    phone: string,
    applicationId: string,
    numberOfMonths: number,
    consentMetadata: Record<string, unknown>
  ): HttpRequest {
    const aaConsentPlus = (consentMetadata.AAConsentRequestPlus ?? {}) as HyperVergeAAConsentRequestPlus;
    const body = aaConsentPlus.response?.body ?? ({} as Partial<HyperVergeAAConsentRequestPlusBody>);
    request.method = HttpMethod.POST;
    request.headers = {
      ...request.headers,
      transactionId: applicationId,
    };
    request.data = {
      consentHandle: body.ConsentHandle,
      custId: phone,
      encryptedFiuId: body.encryptedFiuId,
      encryptedRequest: body.encryptedRequest,
      numberOfMonths: String(numberOfMonths),
      requestDate: body.requestDate,
    };
    return request;
  }

  protected parseFIResponse(data: unknown): AccountAggregatorFIResult {
    const res = data as HyperVergeFIResponse;

    console.log(`[${this.config.logPrefix}] FI Request response: ${JSON.stringify(res)}`);
    if (res.status !== 'success' || !res.result?.AAFIRequest?.response?.body?.sessionId) {
      throw new Error(`HyperVerge FI request failed (${res.statusCode}): ${JSON.stringify(res)}`);
    }

    const { sessionId, ...fiRequestBody } = res.result.AAFIRequest.response.body;

    return {
      sessionId,
      consentStatus: res.result.consentStatus,
      consentId: fiRequestBody.consentId,
      metadata: {
        requestId: res.metaData?.requestId,
        AAConsentStatus: res.result.AAConsentStatus as unknown as Record<string, unknown>,
        AAFIRequest: {
          statusCode: res.result.AAFIRequest.statusCode,
          header: res.result.AAFIRequest.response.header,
          body: fiRequestBody,
        },
      },
    };
  }

  protected buildFIStatusRequest(
    request: HttpRequest,
    phone: string,
    applicationId: string,
    consentMetadata: Record<string, unknown>
  ): HttpRequest {
    // consentMetadata contains AAConsentRequestPlus (consent step) and fiRequest (FI request step)
    const aaConsentPlus = (consentMetadata.AAConsentRequestPlus ?? {}) as HyperVergeAAConsentRequestPlus;
    const aaUserLogin = (consentMetadata.AAUserLogin ?? {}) as HyperVergeAAUserLogin;
    const fiRequest = (consentMetadata.fiRequest ?? {}) as Record<string, unknown>;
    const aafiFIRequest = (fiRequest.AAFIRequest ?? {}) as { body?: { consentId?: string; sessionId?: string } };

    request.method = HttpMethod.POST;
    request.headers = {
      ...request.headers,
      transactionId: applicationId,
    };
    request.data = {
      consentId: aafiFIRequest.body?.consentId ?? '',
      sessionId: aafiFIRequest.body?.sessionId ?? '',
      consentHandle: aaConsentPlus.response?.body?.ConsentHandle ?? '',
      custId: phone,
      Authorization: aaUserLogin.response?.body?.token ?? '',
    };
    return request;
  }

  protected parseFIStatusResponse(data: unknown): AccountAggregatorFIStatusResult {
    const res = data as HyperVergeFIStatusResponse;

    if (res.status !== 'success') {
      throw new Error(`HyperVerge FI status check failed (${res.statusCode}): ${JSON.stringify(res)}`);
    }

    const body = res.result?.details?.body;

    return {
      fiRequestStatus: body?.fiRequestStatus ?? 'UNKNOWN',
      accounts: body?.accounts ?? [],
      raw: res.result as unknown as Record<string, unknown>,
    };
  }

  protected buildFIDataRequest(
    request: HttpRequest,
    phone: string,
    applicationId: string,
    consentId: string,
    sessionId: string
  ): HttpRequest {
    request.method = HttpMethod.POST;
    request.headers = {
      ...request.headers,
      transactionId: applicationId,
    };
    request.data = {
      consentId,
      sessionId,
      custId: phone,
      transactionAmountThreshold: 0,
      returnTransactionAmountAboveThreshold: false,
    };
    return request;
  }

  protected parseFIDataResponse(data: unknown): AccountAggregatorFIDataResult {
    const res = data as HyperVergeFIDataResponse;

    if (res.status !== 'success') {
      throw new Error(`HyperVerge FI data fetch failed (${res.statusCode}): ${JSON.stringify(res)}`);
    }

    const accounts = res.result?.details?.body?.accounts ?? [];

    return {
      accounts,
      raw: res.result as unknown as Record<string, unknown>,
    };
  }
}
