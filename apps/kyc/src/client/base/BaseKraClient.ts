import axios, { type AxiosInstance } from 'axios';
import type { IKraClient } from '../../interfaces/KraClient';
import type { KraPanInquiryData, KraKycData } from '../../types/kra.types';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import { KraErrorCode, KraDepository, KraRegistrarCode } from '../../enums/KYCEnums';
import { KraError } from '../../classes/KraError';

export interface KraProviderConfig {
  name: string;
  baseUrl: string;
  endPoints: {
    panStatus: string;
    panDetails: string;
  };
  /**
   * IMPORTANT: only static, non-changing values.
   * The axios instance is cached for the lifetime of the singleton.
   */
  headers: Record<string, string>;
  logPrefix: string;
}

/**
 * Base KRA Client — Template Method pattern
 *
 * Two-step CVL-KRA flow:
 *   1. PAN status inquiry  → derive depository registrar
 *   2. PAN details fetch   → validate and return KRA data
 */
export abstract class BaseKraClient implements IKraClient {
  protected abstract config: KraProviderConfig;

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
  // Step 1: PAN status inquiry
  // ---------------------------------------------------------------------------

  protected abstract buildGetKraPanStatusRequest(request: HttpRequest, applicationId: string, pan: string, dob: string): HttpRequest;

  /** Return { status: '' } when no record exists — base class will throw NO_RECORD. */
  protected abstract parseGetKraPanStatusResponse(data: unknown): KraPanInquiryData;

  // ---------------------------------------------------------------------------
  // Step 2: PAN details fetch
  // ---------------------------------------------------------------------------

  protected abstract buildGetKraDetailsRequest(
    request: HttpRequest,
    applicationId: string,
    pan: string,
    dob: string,
    depository: string
  ): HttpRequest;

  /**
   * Throw KraError(PAN_DOB_MISMATCH) for WEBERR-012 vendor responses.
   * Leave errorCode/errorDescription on the returned object for other errors.
   */
  protected abstract parseGetKraDetailsResponse(data: unknown): KraKycData;

  // ---------------------------------------------------------------------------
  // General KRA protocol helpers — standard CVL-KRA, not vendor-specific
  // ---------------------------------------------------------------------------

  /**
   * Derives the KRA depository registrar from the first character of the
   * 3-digit PAN status code ('XYZ'). Mirrors Go's GetKRDepositoryByCode.
   *
   *   '0' → CVLKRA  '1' → NDML  '2' → DOTEX  '3' → CAMS  '4' → KARVY  '5' → BSE
   *   empty / unknown → CVLKRA (matches Go default)
   */
  protected getDepositoryFromStatus(status: string): KraDepository {
    if (!status) return KraDepository.CVLKRA;
    const map: Record<KraRegistrarCode, KraDepository> = {
      [KraRegistrarCode.CVLKRA]: KraDepository.CVLKRA,
      [KraRegistrarCode.NDML]: KraDepository.NDML,
      [KraRegistrarCode.DOTEX]: KraDepository.DOTEX,
      [KraRegistrarCode.CAMS]: KraDepository.CAMS,
      [KraRegistrarCode.KARVY]: KraDepository.KARVY,
      [KraRegistrarCode.BSE]: KraDepository.BSE,
    };
    return map[status.charAt(0) as KraRegistrarCode] ?? KraDepository.CVLKRA;
  }

  /**
   * Returns true when the KRA error code is a hard rejection (not DOB mismatch or empty).
   * Matches hasValidKRAError in Go.
   */
  protected hasValidKraError(kraData: KraKycData): boolean {
    return !!kraData.errorCode && kraData.errorCode !== 'WEBERR-012';
  }

  // ---------------------------------------------------------------------------
  // Public
  // ---------------------------------------------------------------------------

  /**
   * @throws KraError(NO_RECORD)        – PAN not found in any KRA database
   * @throws KraError(PAN_DOB_MISMATCH) – DOB doesn't match KRA registry
   * @throws KraError(KRA_REJECTED)     – KRA explicitly rejects the PAN
   */
  async getKraData(applicationId: string, pan: string, dob: string): Promise<KraKycData> {
    console.log(`[${this.config.logPrefix}] Fetching KRA data — PAN: ${pan}  DOB: ${dob}`);

    // Step 1: determine which depository holds this PAN
    const statusReq = this.buildGetKraPanStatusRequest(
      { path: this.config.endPoints.panStatus, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId,
      pan,
      dob
    );
    const kraStatusResult = this.parseGetKraPanStatusResponse(await this.execute<unknown>(statusReq));
    const depository = this.getDepositoryFromStatus(kraStatusResult.status);
    console.log(`[${this.config.logPrefix}] KRA depository resolved: ${depository}`);

    // Step 2: fetch full KRA details using resolved depository
    const detailsReq = this.buildGetKraDetailsRequest(
      { path: this.config.endPoints.panDetails, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId,
      pan,
      dob,
      depository
    );
    const kraData = this.parseGetKraDetailsResponse(await this.execute<unknown>(detailsReq));

    if (this.hasValidKraError(kraData)) {
      console.error(`[${this.config.logPrefix}] KRA rejected PAN: ${pan} — ${kraData.errorCode}: ${kraData.errorDescription}`);
      throw new KraError(KraErrorCode.KRA_REJECTED, kraData.errorDescription);
    }

    if (kraData.errorCode === 'WEBERR-012') {
      console.error(`[${this.config.logPrefix}] KRA PAN/DOB mismatch for PAN: ${pan}`);
      throw new KraError(KraErrorCode.PAN_DOB_MISMATCH);
    }

    if (!kraData.status) {
      console.log(`[${this.config.logPrefix}] KRA returned no status for PAN: ${pan}`);
      throw new KraError(KraErrorCode.NO_RECORD);
    }

    if (kraData.status.substring(1) === '05') {
      console.log(`[${this.config.logPrefix}] PAN not found in KRA database: ${pan}`);
      throw new KraError(KraErrorCode.NO_RECORD);
    }

    return kraData;
  }
}
