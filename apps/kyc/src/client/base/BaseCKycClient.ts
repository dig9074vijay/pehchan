import axios, { type AxiosInstance } from 'axios';
import type { ICKycClient, CKycInitiateResult } from '../../interfaces/CKycClient';
import type { CKycDownloadData, CKycStatusResponse } from '../../types/ckyc.types';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import { CKycErrorCode } from '../../enums/KYCEnums';
import { CKycError } from '../../classes/CKycError';

export interface CKycProviderConfig {
  name: string;
  baseUrl: string;
  endPoints: {
    checkStatus: string;
    download: string;
    validateOtp: string;
  };
  /**
   * IMPORTANT: only static, non-changing values (base URL, API keys, Content-Type).
   * The axios instance is cached for the lifetime of the singleton.
   * Per-request values must be set inside build*Request() on request.headers.
   */
  headers: Record<string, string>;
  logPrefix: string;
}

/**
 * Base CKYC Client — Template Method pattern
 *
 * Flow:
 *   1. Base class builds a default HttpRequest (correct endpoint, default headers)
 *   2. Concrete client's build*Request() mutates it for the provider
 *   3. Base class dispatches via execute()
 *   4. Concrete client's parse*Response() maps raw response to typed result
 */
export abstract class BaseCKycClient implements ICKycClient {
  protected abstract config: CKycProviderConfig;

  private _httpClient: AxiosInstance | null = null;

  private get httpClient(): AxiosInstance {
    if (!this._httpClient) {
      this._httpClient = axios.create({
        baseURL: this.config.baseUrl,
        headers: this.config.headers,
        // Never let axios throw on non-2XX — pass every response to the
        // concrete client's parse*Response() for domain-aware handling.
        validateStatus: () => true,
      });
    }
    return this._httpClient;
  }

  protected async execute<T>(request: HttpRequest): Promise<T> {
    const response = await this.httpClient.request<T>({
      url: request.path,
      method: request.method,
      headers: request.headers,
      data: request.data,
      params: request.params,
    });
    return response.data;
  }

  // ---------------------------------------------------------------------------
  // Legacy: search-only check (used by getCKycData)
  // ---------------------------------------------------------------------------

  /** Mutate the pre-populated request with provider-specific body/headers. */
  protected abstract buildCheckCKycStatusRequest(request: HttpRequest, applicationId: string, pan: string): HttpRequest;

  /** Map raw response → CKycStatusResponse. Return { success: false } when no record exists. */
  protected abstract parseCheckCKycStatusResponse(data: unknown): CKycStatusResponse;

  private async checkCKycStatus(applicationId: string, pan: string): Promise<CKycStatusResponse> {
    console.log(`[${this.config.logPrefix}] Checking CKYC status — PAN: ${pan}`);
    const req = this.buildCheckCKycStatusRequest(
      { path: this.config.endPoints.checkStatus, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId,
      pan
    );
    return this.parseCheckCKycStatusResponse(await this.execute<unknown>(req));
  }

  // ---------------------------------------------------------------------------
  // New two-step flow: initiate (search + trigger OTP) → validate OTP + download
  // ---------------------------------------------------------------------------

  /** Build POST /api/v1/start request with mobileNo (triggers OTP when record found). */
  protected abstract buildInitiateCKycRequest(request: HttpRequest, applicationId: string, pan: string, mobile: string): HttpRequest;

  /**
   * Parse /api/v1/start response.
   * Return { found: true, requestId } when OTP was triggered.
   * Return { found: false } on 404.
   * Throw on auth/server errors.
   */
  protected abstract parseInitiateCKycResponse(data: unknown): CKycInitiateResult;

  /** Build POST /api/v1/validateOtpAndDownload request. */
  protected abstract buildValidateOtpRequest(request: HttpRequest, applicationId: string, requestId: string, otp: string): HttpRequest;

  // ---------------------------------------------------------------------------
  // Legacy download (kept for getCKycData backward compat)
  // ---------------------------------------------------------------------------

  /** Mutate the pre-populated request for the download call. */
  protected abstract buildDownloadCKycDataRequest(request: HttpRequest, applicationId: string, ckycId: string, dob: string): HttpRequest;

  /**
   * Map raw response → CKycDownloadData.
   * Throw CKycError(PAN_DOB_MISMATCH) when the provider signals a DOB mismatch.
   */
  protected abstract parseDownloadCKycDataResponse(data: unknown): CKycDownloadData;

  // ---------------------------------------------------------------------------
  // Public
  // ---------------------------------------------------------------------------

  /**
   * Step 1 of the new CKYC flow.
   * Calls /api/v1/start with PAN + mobileNo. If a record exists the provider
   * triggers an OTP and returns { found: true, requestId }.
   * Returns { found: false } when no CKYC record exists for the PAN.
   * @throws on auth (401) or server (500) errors
   */
  async initiateCKyc(applicationId: string, pan: string, mobile: string): Promise<CKycInitiateResult> {
    console.log(`[${this.config.logPrefix}] Initiating CKYC search — PAN: ${pan}`);
    const req = this.buildInitiateCKycRequest(
      { path: this.config.endPoints.checkStatus, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId,
      pan,
      mobile
    );
    return this.parseInitiateCKycResponse(await this.execute<unknown>(req));
  }

  /**
   * Step 2 of the new CKYC flow.
   * Calls /api/v1/validateOtpAndDownload with the requestId from initiateCKyc.
   * @throws CKycError(OTP_INVALID)   – wrong OTP, attemptsRemaining > 0
   * @throws CKycError(OTP_EXHAUSTED) – all attempts used, session terminated
   */
  async validateOtpAndDownload(applicationId: string, requestId: string, otp: string): Promise<CKycDownloadData> {
    console.log(`[${this.config.logPrefix}] Validating CKYC OTP — requestId: ${requestId}`);
    const req = this.buildValidateOtpRequest(
      { path: this.config.endPoints.validateOtp, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId,
      requestId,
      otp
    );
    return this.parseDownloadCKycDataResponse(await this.execute<unknown>(req));
  }

  /**
   * @deprecated Use initiateCKyc + validateOtpAndDownload instead.
   * @throws CKycError(NO_RECORD)        – PAN not in the CKYC registry
   * @throws CKycError(PAN_DOB_MISMATCH) – DOB doesn't match registry
   */
  async getCKycData(applicationId: string, pan: string, dob: string): Promise<CKycDownloadData> {
    console.log(`[${this.config.logPrefix}] Getting CKYC data — PAN: ${pan}  DOB: ${dob}`);

    const statusResponse = await this.checkCKycStatus(applicationId, pan);
    if (!statusResponse.success || !statusResponse.search_response?.ckyc_number) {
      throw new CKycError(CKycErrorCode.NO_RECORD);
    }

    const req = this.buildDownloadCKycDataRequest(
      { path: this.config.endPoints.download, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId,
      statusResponse.search_response.ckyc_number,
      dob
    );
    return this.parseDownloadCKycDataResponse(await this.execute<unknown>(req));
  }
}
