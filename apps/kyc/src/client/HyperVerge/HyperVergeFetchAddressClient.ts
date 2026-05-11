import axios, { type AxiosInstance } from 'axios';
import { Service } from 'typedi';
import type { IFetchAddressClient } from '../../interfaces/FetchAddressClient';
import type {
  DigilockerStartRequest,
  DigilockerStartResult,
  DigilockerAadhaarDetailsRequest,
  AadhaarAddressDetails,
} from '../../types/fetchAddress.types';
import { PAN_VERIFICATION_CONFIG } from '../../config/panVerificationConfig';

// ---------------------------------------------------------------------------
// HyperVerge Digilocker Start API response shape
// POST https://ind-verify.hyperverge.co/api/digilocker/start
// ---------------------------------------------------------------------------
interface HyperVergeDigilockerStartResponse {
  status: 'success' | 'failure';
  statusCode: string;
  message?: string;
  result?: {
    url?: string;
  };
}

// ---------------------------------------------------------------------------
// HyperVerge Digilocker eAadhaar Details API response shape
// POST https://ind-verify.hyperverge.co/api/digilocker/eAadhaarDetails
// ---------------------------------------------------------------------------
interface HyperVergeEAadhaarDetailsResponse {
  status: 'success' | 'failure';
  statusCode: string;
  message?: string;
  result?: {
    name?: string;
    dob?: string;
    address?: string;
    maskedAadhaarNumber?: string;
    photo?: string;
    aadhaarFile?: string;
    xmlAadhaarFile?: string;
  };
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

const BASE_URL = 'https://ind-verify.hyperverge.co';
const LOG_PREFIX = '[HyperVergeFetchAddressClient]';

@Service()
export class HyperVergeFetchAddressClient implements IFetchAddressClient {
  private _httpClient: AxiosInstance | null = null;

  private get httpClient(): AxiosInstance {
    if (!this._httpClient) {
      this._httpClient = axios.create({
        baseURL: BASE_URL,
        headers: {
          'Content-Type': 'application/json',
          appId: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_ID,
          appKey: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_SECRET,
        },
        // Pass every response to domain-aware handlers; do not throw on non-2XX.
        validateStatus: () => true,
      });
    }
    return this._httpClient;
  }

  /**
   * Initiate the Digilocker OAuth flow.
   * Returns the Digilocker authorization URL to redirect the user to.
   */
  async initiateDigilockerFlow(transactionId: string, request: DigilockerStartRequest): Promise<DigilockerStartResult> {
    console.log(`${LOG_PREFIX} Initiating Digilocker flow — transactionId: ${transactionId}, referenceId: ${request.referenceId}`);

    const response = await this.httpClient.post<HyperVergeDigilockerStartResponse>(
      '/api/digilocker/start',
      {
        referenceId: request.referenceId,
        redirectURL: request.redirectURL,
        useCustomAuthFlow: request.useCustomAuthFlow ?? 'no',
        usePinlessAuth: request.usePinlessAuth ?? 'no',
        flow: request.flow ?? 'signin',
      },
      {
        headers: {
          transactionId,
        },
      }
    );

    const body = response.data;

    if (body.status !== 'success' || !body.result?.url) {
      console.error(`${LOG_PREFIX} Failed to initiate Digilocker flow:`, body);
      throw new Error(body.message ?? 'Failed to initiate Digilocker flow');
    }

    console.log(`${LOG_PREFIX} Digilocker flow initiated — referenceId: ${request.referenceId}`);
    return { url: body.result.url };
  }

  /**
   * Fetch the user's Aadhaar address details after they have completed
   * the Digilocker authentication flow.
   */
  async getAadhaarDetails(transactionId: string, request: DigilockerAadhaarDetailsRequest): Promise<AadhaarAddressDetails> {
    console.log(`${LOG_PREFIX} Fetching Aadhaar details — transactionId: ${transactionId}, referenceId: ${request.referenceId}`);

    const response = await this.httpClient.post<HyperVergeEAadhaarDetailsResponse>(
      '/api/digilocker/eAadhaarDetails',
      {
        referenceId: request.referenceId,
        aadhaarFile: request.aadhaarFile ?? 'yes',
      },
      {
        headers: {
          // HyperVerge uses capitalised header names for this endpoint
          appID: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_ID,
          appKey: PAN_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_SECRET,
          transactionID: transactionId,
        },
      }
    );

    const body = response.data;

    if (body.status !== 'success' || !body.result) {
      console.error(`${LOG_PREFIX} Failed to fetch Aadhaar details:`, body);
      throw new Error(body.message ?? 'Failed to fetch Aadhaar details from Digilocker');
    }

    const r = body.result;

    if (!r.name || !r.address || !r.maskedAadhaarNumber) {
      console.error(`${LOG_PREFIX} Incomplete Aadhaar details received:`, r);
      throw new Error('Incomplete Aadhaar details received from Digilocker');
    }

    console.log(`${LOG_PREFIX} Aadhaar details fetched — maskedAadhaar: ${r.maskedAadhaarNumber}`);

    return {
      name: r.name,
      dob: r.dob ?? '',
      address: r.address,
      maskedAadhaarNumber: r.maskedAadhaarNumber,
      photo: r.photo ?? '',
      aadhaarFile: r.aadhaarFile,
      xmlAadhaarFile: r.xmlAadhaarFile,
    };
  }
}
