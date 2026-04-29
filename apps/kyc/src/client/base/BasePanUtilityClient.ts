import axios, { type AxiosInstance } from 'axios';
import type { IPanUtilityClient } from '../../interfaces/PanUtilityClient';
import type { PanVerificationResult } from '../../types/pan.types';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';

export interface PanVerifyProviderConfig {
  name: string;
  baseUrl: string;
  endPoints: {
    opv: string;
    fetchPanDetails: string;
  };
  /**
   * IMPORTANT: only static, non-changing values.
   * The axios instance is cached for the lifetime of the singleton.
   */
  headers: Record<string, string>;
  logPrefix: string;
}

/**
 * Base PAN Verify Client — Template Method pattern
 *
 * Single-step OPV flow:
 *   1. Base class builds a default HttpRequest
 *   2. Concrete client's buildVerifyPanRequest() sets provider-specific body
 *   3. Base class dispatches via execute()
 *   4. Concrete client's parseVerifyPanResponse() maps to PanVerificationResult
 */
export abstract class BasePanUtilityClient implements IPanUtilityClient {
  protected abstract config: PanVerifyProviderConfig;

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

  protected abstract buildVerifyPanRequest(
    request: HttpRequest,
    applicationId: string,
    pan: string,
    name: string,
    fatherName: string,
    dob: string
  ): HttpRequest;

  /**
   * Map raw OPV response to PanVerificationResult.
   * Throw a plain Error on infrastructure failure.
   * Return business outcomes (invalid PAN, not linked) as fields — do not throw.
   */
  protected abstract parseVerifyPanResponse(data: unknown): PanVerificationResult;

  protected abstract buildGetFullNameRequest(request: HttpRequest, applicationId: string, pan: string): HttpRequest;

  /**
   * Map raw fetch-pan-details response to a full name string.
   * Return empty string when name is absent in the response.
   * Throw a plain Error on infrastructure failure.
   */
  protected abstract parseGetFullNameResponse(data: unknown): string;

  /** @throws Error on infrastructure failure */
  async verifyPan(applicationId: string, pan: string, name: string, fatherName: string, dob: string): Promise<PanVerificationResult> {
    console.log(`[${this.config.logPrefix}] OPV verification — PAN: ${pan}`);
    const req = this.buildVerifyPanRequest(
      { path: this.config.endPoints.opv, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId,
      pan,
      name,
      fatherName,
      dob
    );
    return this.parseVerifyPanResponse(await this.execute<unknown>(req));
  }

  /** @throws Error on infrastructure failure */
  async getFullNameFromPan(applicationId: string, pan: string): Promise<string> {
    console.log(`[${this.config.logPrefix}] Fetching full name — PAN: ${pan}`);
    const req = this.buildGetFullNameRequest(
      { path: this.config.endPoints.fetchPanDetails, method: HttpMethod.POST, headers: { ...this.config.headers } },
      applicationId,
      pan
    );
    return this.parseGetFullNameResponse(await this.execute<unknown>(req));
  }
}
