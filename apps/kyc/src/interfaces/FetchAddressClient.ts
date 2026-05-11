import type {
  DigilockerStartRequest,
  DigilockerStartResult,
  DigilockerAadhaarDetailsRequest,
  AadhaarAddressDetails,
} from '../types/fetchAddress.types';

export interface IFetchAddressClient {
  /**
   * Initiate the Digilocker authentication flow.
   * Returns the Digilocker OAuth URL to redirect the user to.
   *
   * @param transactionId - Unique transaction ID for this request (used as the HyperVerge transactionId header)
   * @param request       - Digilocker start parameters
   * @throws Error on infrastructure failure or when HyperVerge returns a non-success status
   */
  initiateDigilockerFlow(transactionId: string, request: DigilockerStartRequest): Promise<DigilockerStartResult>;

  /**
   * Fetch the user's Aadhaar address details after they have completed
   * the Digilocker authentication flow.
   *
   * @param transactionId - The same transaction ID used in initiateDigilockerFlow
   * @param request       - eAadhaar details request parameters
   * @throws Error on infrastructure failure or when HyperVerge returns a non-success status
   */
  getAadhaarDetails(transactionId: string, request: DigilockerAadhaarDetailsRequest): Promise<AadhaarAddressDetails>;
}
