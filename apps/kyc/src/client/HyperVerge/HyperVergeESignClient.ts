import { Service } from 'typedi';
import { BaseESignClient, ESignProviderConfig } from '../base/BaseESignClient';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import type { GenerateESignRequest, GenerateESignResult, ESignStatusResult } from '../../interfaces/ESignClient';
import { ESIGN_CONFIG } from '../../config/eSignConfig';

// ---------------------------------------------------------------------------
// HyperVerge raw API response shapes
// ---------------------------------------------------------------------------

interface HyperVergeESignResponse {
  status: 'success' | 'failure';
  statusCode: number;
  result?: {
    signUrl: string;
    documentId: string;
  };
  metadata?: {
    requestId: string;
    transactionId: string;
  };
  message?: string;
}

/** POST /v1/getSignedDocument response */
interface HyperVergeGetSignedDocumentResponse {
  status: 'success' | 'failure';
  statusCode: number;
  metaData?: {
    requestId: string;
    transactionId: string;
  };
  result?: {
    data?: {
      documentId: string;
      s3Url: string;
      signed: boolean;
      expired: boolean;
      certificateData?: {
        name?: string;
        pincode?: string;
        gender?: string;
        state?: string;
        title?: string;
        yob?: string;
      };
      inviteeDetails?: {
        inviteeName?: string;
        inviteeEmail?: string;
        inviteePhone?: string;
      };
    };
  };
  message?: string;
}

@Service()
export class HyperVergeESignClient extends BaseESignClient {
  protected config: ESignProviderConfig = {
    name: 'HyperVerge',
    baseUrl: ESIGN_CONFIG.HYPERVERGE.BASE_URL,
    endPoints: {
      generateESign: '/v1/esignStart',
      getStatus: '/v1/getSignedDocument',
    },
    headers: {
      'Content-Type': 'application/json',
      appId: ESIGN_CONFIG.HYPERVERGE.APP_ID,
      appKey: ESIGN_CONFIG.HYPERVERGE.APP_KEY,
    },
    logPrefix: '[HyperVergeESignClient]',
  };

  // -------------------------------------------------------------------------
  // generateESignRequest
  // -------------------------------------------------------------------------

  protected buildGenerateRequest(httpRequest: HttpRequest, request: GenerateESignRequest): void {
    // HyperVerge requires transactionId both as a header and in the body
    httpRequest.headers['transactionId'] = request.transactionId;

    httpRequest.data = {
      transactionId: request.transactionId,
      urlType: ESIGN_CONFIG.HYPERVERGE.URL_TYPE,
      redirectUrl: ESIGN_CONFIG.HYPERVERGE.REDIRECT_URL,
      inputs: {
        inviteeName: request.inviteeName,
        inviteeEmail: request.inviteeEmail,
        inviteePhone: request.inviteePhone,
        // HyperVerge expects coordinates as a JSON-stringified array
        coordinates: JSON.stringify(request.coordinates),
        file: request.fileBase64,
      },
    };
  }

  protected parseGenerateResponse(raw: unknown): GenerateESignResult {
    const response = raw as HyperVergeESignResponse;

    if (response.status !== 'success' || !response.result) {
      throw new Error(`[HyperVergeESignClient] generateESignRequest failed: ${response.message ?? JSON.stringify(raw)}`);
    }

    return {
      signUrl: response.result.signUrl,
      documentId: response.result.documentId,
    };
  }

  // -------------------------------------------------------------------------
  // getESignStatus
  // -------------------------------------------------------------------------

  protected buildStatusRequest(httpRequest: HttpRequest, documentId: string): void {
    // HyperVerge uses POST with a JSON body; serviceId S2 = e-sign service
    // transactionId must be unique per request (used for tracing on HyperVerge side)
    const transactionId = `status_${documentId}_${Date.now()}`;
    httpRequest.method = HttpMethod.POST;
    httpRequest.headers['transactionId'] = transactionId;
    httpRequest.data = {
      documentId,
      serviceId: 'S2',
    };
  }

  protected parseStatusResponse(raw: unknown, documentId: string): ESignStatusResult {
    const response = raw as HyperVergeGetSignedDocumentResponse;

    if (response.status !== 'success' || !response.result?.data) {
      return { status: 'failed', documentId };
    }

    const data = response.result.data;

    let status: 'pending' | 'completed' | 'failed';
    if (data.expired) {
      status = 'failed';
    } else if (data.signed) {
      status = 'completed';
    } else {
      status = 'pending';
    }

    return {
      status,
      documentId: data.documentId ?? documentId,
      signedDocumentUrl: data.s3Url,
    };
  }
}
