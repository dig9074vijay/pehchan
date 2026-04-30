import type { RpdCreateResult, RpdStatusResult } from '../types/bank.types';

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
}
