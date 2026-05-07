import axios, { type AxiosInstance } from 'axios';
import type { IAccountAggregatorClient } from '../../interfaces/AccountAggregatorClient';
import type {
  AccountAggregatorConsentResult,
  AccountAggregatorFIResult,
  AccountAggregatorFIStatusResult,
  AccountAggregatorFIDataResult,
} from '../../types/accountAggregator.types';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';

export interface AccountAggregatorProviderConfig {
  name: string;
  baseUrl: string;
  endPoints: {
    createConsent: string;
    fiRequest: string;
    fiStatus: string;
    fiData: string;
  };
  /**
   * IMPORTANT: only static, non-changing values.
   * The axios instance is cached for the lifetime of the singleton.
   */
  headers: Record<string, string>;
  logPrefix: string;
}

/**
 * Base Account Aggregator Client — Template Method pattern
 *
 * Consent creation flow:
 *   1. Base class builds a default HttpRequest
 *   2. Concrete client's buildCreateConsentRequest() sets provider-specific body/headers
 *   3. Base class dispatches via execute()
 *   4. Concrete client's parseCreateConsentResponse() maps to AccountAggregatorConsentResult
 */
export abstract class BaseAccountAggregatorClient implements IAccountAggregatorClient {
  protected abstract config: AccountAggregatorProviderConfig;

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

  protected abstract buildCreateConsentRequest(request: HttpRequest, phone: string, applicationId: string): HttpRequest;
  protected abstract parseCreateConsentResponse(data: unknown): AccountAggregatorConsentResult;

  protected abstract buildFIRequest(
    request: HttpRequest,
    phone: string,
    applicationId: string,
    numberOfMonths: number,
    consentMetadata: Record<string, unknown>
  ): HttpRequest;
  protected abstract parseFIResponse(data: unknown): AccountAggregatorFIResult;

  protected abstract buildFIStatusRequest(
    request: HttpRequest,
    phone: string,
    applicationId: string,
    consentMetadata: Record<string, unknown>
  ): HttpRequest;
  protected abstract parseFIStatusResponse(data: unknown): AccountAggregatorFIStatusResult;

  protected abstract buildFIDataRequest(
    request: HttpRequest,
    phone: string,
    applicationId: string,
    consentId: string,
    sessionId: string
  ): HttpRequest;
  protected abstract parseFIDataResponse(data: unknown): AccountAggregatorFIDataResult;

  /**
   * Map raw consent creation response to AccountAggregatorConsentResult.
   * Throw a plain Error on infrastructure failure.
   * Return business outcomes as fields — do not throw.
   */

  /** @throws Error on infrastructure failure */
  async createAccountDetailsConsent(phone: string, applicationId: string): Promise<AccountAggregatorConsentResult> {
    console.log(`[${this.config.logPrefix}] Creating account aggregator consent for phone: ${phone}, applicationId: ${applicationId}`);
    const req = this.buildCreateConsentRequest(
      { path: this.config.endPoints.createConsent, method: HttpMethod.POST, headers: { ...this.config.headers } },
      phone,
      applicationId
    );
    return this.parseCreateConsentResponse(await this.execute<unknown>(req));
  }

  /** @throws Error on infrastructure failure */
  async requestFinancialData(
    phone: string,
    applicationId: string,
    numberOfMonths: number,
    consentMetadata: Record<string, unknown>
  ): Promise<AccountAggregatorFIResult> {
    console.log(`[${this.config.logPrefix}] Requesting financial data for applicationId: ${applicationId}`);
    const req = this.buildFIRequest(
      { path: this.config.endPoints.fiRequest, method: HttpMethod.POST, headers: { ...this.config.headers } },
      phone,
      applicationId,
      numberOfMonths,
      consentMetadata
    );
    return this.parseFIResponse(await this.execute<unknown>(req));
  }

  /** @throws Error on infrastructure failure */
  async getFIStatus(
    phone: string,
    applicationId: string,
    consentMetadata: Record<string, unknown>
  ): Promise<AccountAggregatorFIStatusResult> {
    console.log(`[${this.config.logPrefix}] Fetching FI status for applicationId: ${applicationId}`);
    const req = this.buildFIStatusRequest(
      { path: this.config.endPoints.fiStatus, method: HttpMethod.POST, headers: { ...this.config.headers } },
      phone,
      applicationId,
      consentMetadata
    );
    return this.parseFIStatusResponse(await this.execute<unknown>(req));
  }

  /** @throws Error on infrastructure failure */
  async getFIData(phone: string, applicationId: string, consentId: string, sessionId: string): Promise<AccountAggregatorFIDataResult> {
    console.log(`[${this.config.logPrefix}] Fetching FI data for applicationId: ${applicationId}`);
    const req = this.buildFIDataRequest(
      { path: this.config.endPoints.fiData, method: HttpMethod.POST, headers: { ...this.config.headers } },
      phone,
      applicationId,
      consentId,
      sessionId
    );
    return this.parseFIDataResponse(await this.execute<unknown>(req));
  }
}
