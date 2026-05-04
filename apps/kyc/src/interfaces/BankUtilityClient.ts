import type { RpdCreateResult, RpdStatusResult, PennyDropRequest, PennyDropResult } from '../types/bank.types';

export interface IBankUtilityClient {
  /**
   * Create a Reverse Penny Drop (RPD) request.
   * Returns the provider-assigned RPD ID and UPI intent link.
   * @throws Error on infrastructure failure (HTTP error, parse failure, etc.)
   */
  createRpdRequest(applicationId: string): Promise<RpdCreateResult>;

  /**
   * Retrieve the status and bank account details for an existing RPD request.
   * @throws Error on infrastructure failure (HTTP error, parse failure, etc.)
   */
  getRpdStatus(applicationId: string, rpdId: string): Promise<RpdStatusResult>;

  /**
   * Verify bank account details using Penny Drop (small amount transfer).
   * Returns verification result with fuzzy match score.
   * @throws Error on infrastructure failure (HTTP error, parse failure, etc.)
   */
  verifyBankAccountPennyDrop(applicationId: string, request: PennyDropRequest): Promise<PennyDropResult>;
}
