import axios, { type AxiosInstance } from 'axios';
import type { IESignClient, GenerateESignRequest, GenerateESignResult, ESignStatusResult } from '../../interfaces/ESignClient';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';

export interface ESignProviderConfig {
  name: string;
  baseUrl: string;
  endPoints: {
    generateESign: string;
    getStatus: string;
  };
  /**
   * Static headers only (appId, appKey, Content-Type).
   * Per-request values (transactionId) are set in build*Request().
   */
  headers: Record<string, string>;
  logPrefix: string;
}

/**
 * Base E-Sign Client — Template Method pattern
 *
 * Flow:
 *   1. Base class builds a default HttpRequest (endpoint, default headers)
 *   2. Concrete client's buildGenerateRequest() sets provider-specific body/headers
 *   3. Base class dispatches via execute()
 *   4. Concrete client's parseGenerateResponse() maps raw response to GenerateESignResult
 */
export abstract class BaseESignClient implements IESignClient {
  protected abstract config: ESignProviderConfig;

  private _httpClient: AxiosInstance | null = null;

  private get httpClient(): AxiosInstance {
    if (!this._httpClient) {
      this._httpClient = axios.create({
        baseURL: this.config.baseUrl,
        headers: this.config.headers,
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

  // -------------------------------------------------------------------------
  // generateESignRequest
  // -------------------------------------------------------------------------

  async generateESignRequest(request: GenerateESignRequest): Promise<GenerateESignResult> {
    const httpRequest: HttpRequest = {
      path: this.config.endPoints.generateESign,
      method: HttpMethod.POST,
      headers: { ...this.config.headers },
    };
    this.buildGenerateRequest(httpRequest, request);
    console.log(`${this.config.logPrefix} Generating e-sign request [txn: ${request.transactionId}]`);
    const raw = await this.execute<unknown>(httpRequest);
    return this.parseGenerateResponse(raw);
  }

  protected abstract buildGenerateRequest(httpRequest: HttpRequest, request: GenerateESignRequest): void;
  protected abstract parseGenerateResponse(raw: unknown): GenerateESignResult;

  // -------------------------------------------------------------------------
  // getESignStatus
  // -------------------------------------------------------------------------

  async getESignStatus(documentId: string): Promise<ESignStatusResult> {
    const httpRequest: HttpRequest = {
      path: this.config.endPoints.getStatus,
      method: HttpMethod.POST,
      headers: { ...this.config.headers },
    };
    this.buildStatusRequest(httpRequest, documentId);
    console.log(`${this.config.logPrefix} Fetching e-sign status [documentId: ${documentId}]`);
    const raw = await this.execute<unknown>(httpRequest);
    return this.parseStatusResponse(raw, documentId);
  }

  protected abstract buildStatusRequest(httpRequest: HttpRequest, documentId: string): void;
  protected abstract parseStatusResponse(raw: unknown, documentId: string): ESignStatusResult;
}
