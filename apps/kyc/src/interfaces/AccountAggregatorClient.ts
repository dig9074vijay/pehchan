import type { AccountAggregatorConsentResult, AccountAggregatorFIResult } from '../types/accountAggregator.types';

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
}
