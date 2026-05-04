import { Service } from 'typedi';
import { BaseAccountAggregatorClient, AccountAggregatorProviderConfig } from '../base/BaseAccountAggregatorClient';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import { ACCOUNT_AGGREGATOR_CONFIG } from '../../config/accountAggregatorConfig';
import type { AccountAggregatorConsentResult, AccountAggregatorFIResult } from '../../types/accountAggregator.types';

// ---------------------------------------------------------------------------
// HyperVerge Account Aggregator — Create Consent API response shape
// https://ind-engine.thomas.hyperverge.co/v1/AAConsentRequest
// ---------------------------------------------------------------------------

interface HyperVergeAAUserLogin {
  rid: string;
  ts: string;
  channelId: string;
  body: {
    token: string;
  };
}

interface HyperVergeAAConsentRequestPlus {
  ecreq: string;
  reqdate: string;
  fi: string;
  ConsentHandle: string;
  url: string;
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

interface HyperVergeFIResponseHeader {
  rid: string;
  ts: string;
  channelId: string;
}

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

    if (res.status !== 'success' || !res.AAConsentRequestPlus?.url) {
      throw new Error(`HyperVerge consent creation failed (${res.statusCode}): ${JSON.stringify(res)}`);
    }

    const { url, ...consentMetadata } = res.AAConsentRequestPlus;

    return {
      url,
      metadata: consentMetadata,
    };
  }

  protected buildFIRequest(
    request: HttpRequest,
    phone: string,
    applicationId: string,
    numberOfMonths: number,
    consentMetadata: Record<string, unknown>
  ): HttpRequest {
    const aaConsent = (consentMetadata.AAConsentRequestPlus ?? {}) as Record<string, string>;
    request.method = HttpMethod.POST;
    request.headers = {
      ...request.headers,
      transactionId: applicationId,
    };
    request.data = {
      consentHandle: aaConsent.ConsentHandle,
      custId: phone,
      encryptedFiuId: aaConsent.fi,
      encryptedRequest: aaConsent.ecreq,
      numberOfMonths: String(numberOfMonths),
      requestDate: aaConsent.reqdate,
    };
    return request;
  }

  protected parseFIResponse(data: unknown): AccountAggregatorFIResult {
    const res = data as HyperVergeFIResponse;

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
}
