/**
 * Account Aggregator domain types
 */

export interface AccountAggregatorConsentRequest {
  phone: string;
}

export interface AccountAggregatorConsentResult {
  /** Consent ID returned by the provider */
  id?: string;
  /** Redirection URL for the user to complete consent flow */
  url: string;
  /** Raw provider response stored as-is for audit and debugging */
  metadata?: Record<string, unknown>;
}

export interface AccountAggregatorFIResult {
  /** Session ID for the FI data fetch, used to track/retrieve the data */
  sessionId: string;
  /** Consent status returned by the provider */
  consentStatus: string;
  consentId: string;
  /** Raw provider response stored as-is for audit and debugging */
  metadata?: Record<string, unknown>;
}

export interface AccountAggregatorFIStatusResult {
  /** Top-level FI request status, e.g. "READY", "PENDING", "FAILED" */
  fiRequestStatus: string;
  accounts: Array<{ linkRefNumber: string; status: string }>;
  /** Raw provider response stored as-is for audit and debugging */
  raw?: Record<string, unknown>;
}

export interface AccountAggregatorFIDataResult {
  accounts: Array<{
    linkRefNumber: string;
    status: string;
    data?: Record<string, unknown>;
  }>;
  /** Raw provider response stored as-is for audit and debugging */
  raw?: Record<string, unknown>;
}
