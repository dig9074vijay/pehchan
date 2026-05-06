export interface ESignCoordinate {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pageNumber: number;
}

export interface GenerateESignRequest {
  /** Unique ID for this transaction — must be unique per call */
  transactionId: string;
  /** Invitee full name */
  inviteeName: string;
  /** Invitee email */
  inviteeEmail: string;
  /** Invitee phone */
  inviteePhone: string;
  /** Base64-encoded PDF document to be signed */
  fileBase64: string;
  /** Signing box coordinates on the PDF */
  coordinates: ESignCoordinate[];
}

export interface GenerateESignResult {
  /** URL to redirect the user to for signing */
  signUrl: string;
  /** Provider-specific document/request ID */
  documentId: string;
}

export interface ESignStatusResult {
  status: 'pending' | 'completed' | 'failed';
  documentId: string;
  signedDocumentUrl?: string;
}

export interface IESignClient {
  /**
   * Initiate an e-sign request and return the sign URL for the user.
   */
  generateESignRequest(request: GenerateESignRequest): Promise<GenerateESignResult>;

  /**
   * Poll the status of a previously initiated e-sign request.
   */
  getESignStatus(documentId: string): Promise<ESignStatusResult>;
}
