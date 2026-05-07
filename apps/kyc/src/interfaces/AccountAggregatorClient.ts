import type {
  AccountAggregatorConsentResult,
  AccountAggregatorFIResult,
  AccountAggregatorFIStatusResult,
  AccountAggregatorFIDataResult,
} from '../types/accountAggregator.types';

export interface IAccountAggregatorClient {
  /**
   * Create an account aggregator consent request.
   * Returns the provider-assigned consent ID and redirection URL.
   * @param phone - The customer's 10-digit contact number
   * @param applicationId - Used as the transactionId for tracking the user journey
   * @throws Error on infrastructure failure (HTTP error, parse failure, etc.)
   */
  createAccountDetailsConsent(phone: string, applicationId: string): Promise<AccountAggregatorConsentResult>;

  /**
   * Trigger a Financial Information (FI) data request after consent is approved.
   * @param phone - The customer's 10-digit contact number
   * @param applicationId - Used as the transactionId
   * @param numberOfMonths - Duration of financial data to request
   * @param consentMetadata - Raw metadata stored from the consent creation step
   * @throws Error on infrastructure failure
   */
  requestFinancialData(
    phone: string,
    applicationId: string,
    numberOfMonths: number,
    consentMetadata: Record<string, unknown>
  ): Promise<AccountAggregatorFIResult>;

  /**
   * Poll the status of a previously submitted FI data request.
   * @param phone - The customer's 10-digit contact number (custId)
   * @param applicationId - Used as the transactionId
   * @param consentMetadata - Metadata stored during consent + FI request steps
   * @throws Error on infrastructure failure
   */
  getFIStatus(phone: string, applicationId: string, consentMetadata: Record<string, unknown>): Promise<AccountAggregatorFIStatusResult>;

  /**
   * Fetch the actual financial data once the FI request status is READY.
   * @param phone - The customer's 10-digit contact number (custId)
   * @param applicationId - Used as the transactionId
   * @param consentId - The consent ID stored on the application
   * @param sessionId - The session ID stored on the application
   * @throws Error on infrastructure failure
   */
  getFIData(phone: string, applicationId: string, consentId: string, sessionId: string): Promise<AccountAggregatorFIDataResult>;
}
