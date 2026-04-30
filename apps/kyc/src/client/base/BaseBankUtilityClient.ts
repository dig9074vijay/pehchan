import axios, { type AxiosInstance } from 'axios';
import type { IBankUtilityClient } from '../../interfaces/BankUtilityClient';
import type { RpdCreateResult, RpdStatusResult } from '../../types/bank.types';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';

export interface BankVerifyProviderConfig {
  name: string;
  baseUrl: string;
  endPoints: {
    createRpd: string;
    /** Path template for RPD status — concrete client interpolates the rpdId */
    getRpdStatus: string;
  };
  /**
   * IMPORTANT: only static, non-changing values.
   * The axios instance is cached for the lifetime of the singleton.
   */
  headers: Record<string, string>;
  logPrefix: string;
}

/**
 * Base Bank Utility Client — Template Method pattern
 *
 * RPD flow:
 *   1. Base class builds a default HttpRequest
 *   2. Concrete client's buildCreateRpdRequest() sets provider-specific body/headers
 *   3. Base class dispatches via execute()
 *   4. Concrete client's parseCreateRpdResponse() maps to RpdCreateResult
 */
export abstract class BaseBankUtilityClient implements IBankUtilityClient {
  protected abstract config: BankVerifyProviderConfig;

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

  protected abstract buildCreateRpdRequest(request: HttpRequest, applicationId: string): HttpRequest;

  /**
   * Map raw RPD creation response to RpdCreateResult.
   * Throw a plain Error on infrastructure failure.
   * Return business outcomes as fields — do not throw.
   */
  protected abstract parseCreateRpdResponse(data: unknown): RpdCreateResult;

  protected abstract buildGetRpdStatusRequest(request: HttpRequest, applicationId: string, rpdId: string): HttpRequest;

  /**
   * Map raw RPD status response to RpdStatusResult.
   * Throw a plain Error on infrastructure failure.
   */
  protected abstract parseGetRpdStatusResponse(data: unknown): RpdStatusResult;

  /** @throws Error on infrastructure failure */
  async createRpdRequest(applicationId: string): Promise<RpdCreateResult> {
    console.log(`[${this.config.logPrefix}] Creating RPD request — applicationId: ${applicationId}`);
    const req = this.buildCreateRpdRequest(
      { path: this.config.endPoints.createRpd, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId
    );
    return this.parseCreateRpdResponse(await this.execute<unknown>(req));
  }

  /** @throws Error on infrastructure failure */
  async getRpdStatus(applicationId: string, rpdId: string): Promise<RpdStatusResult> {
    console.log(`[${this.config.logPrefix}] Fetching RPD status — rpdId: ${rpdId}`);
    const req = this.buildGetRpdStatusRequest(
      { path: this.config.endPoints.getRpdStatus, method: HttpMethod.GET, headers: { ...this.config.headers } },
      applicationId,
      rpdId
    );
    return this.parseGetRpdStatusResponse(await this.execute<unknown>(req));
  }
}
