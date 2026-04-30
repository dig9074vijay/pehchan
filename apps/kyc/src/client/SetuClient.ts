import { Service } from 'typedi';
import { SetuPANResponse } from '../types';

@Service()
export class SetuClient {
  /**
   * Mock PAN details retrieval from Setu
   */
  async getPanDetails(pan: string): Promise<SetuPANResponse> {
    console.log('[SetuClient] Fetching PAN details for:', pan);

    return {
      pan,
      fullName: 'JOHN DOE',
      category: 'Individual',
      aadhaarSeedingStatus: 'Y',
      lastUpdatedOn: new Date().toISOString(),
    };
  }

  /**
   * Mock Account Aggregator consent creation
   */
  async createAccountDetailsConsent(
    applicationId: string,
    _mobile: string,
    _pan: string
  ): Promise<{
    consentId: string;
    redirectUrl: string;
  }> {
    console.log('[SetuClient] Creating account aggregator consent for:', applicationId);

    return {
      consentId: `CONSENT_${applicationId}_${Date.now()}`,
      redirectUrl: `https://mock-setu.in/consent/${applicationId}`,
    };
  }

  /**
   * Mock consent status check
   */
  async getConsentStatus(consentId: string): Promise<{
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    approvedAt?: string;
  }> {
    console.log('[SetuClient] Checking consent status for:', consentId);

    return {
      status: 'APPROVED',
      approvedAt: new Date().toISOString(),
    };
  }

  /**
   * Mock financial data request
   */
  async createDataRequest(consentId: string): Promise<{
    dataRequestId: string;
    sessionId: string;
  }> {
    console.log('[SetuClient] Creating data request for consent:', consentId);

    return {
      dataRequestId: `DR_${consentId}_${Date.now()}`,
      sessionId: `SESSION_${Date.now()}`,
    };
  }

  /**
   * Mock financial information fetching
   */
  async getFIData(sessionId: string): Promise<{
    status: 'PENDING' | 'SUCCESS' | 'FAILED';
    data?: {
      accounts: Array<{
        accountNumber: string;
        ifsc: string;
        accountType: string;
        transactions: any[];
      }>;
    };
  }> {
    console.log('[SetuClient] Fetching FI data for session:', sessionId);

    return {
      status: 'SUCCESS',
      data: {
        accounts: [
          {
            accountNumber: '1234567890',
            ifsc: 'SBIN0001234',
            accountType: 'SAVINGS',
            transactions: [
              {
                date: '2024-01-15',
                amount: 5000,
                type: 'CREDIT',
                balance: 50000,
              },
            ],
          },
        ],
      },
    };
  }

  /**
   * Mock Reverse Penny Drop request
   *
   * TODO: Real implementation — POST https://prod.setu.co/api/bav/reverse-penny-drop
   *   Headers: x-client-id, x-client-secret (or JWT), Content-Type: application/json
   *   Body: { additionalData: { id: applicationId } }
   *   Validate: response.status === 'BAV_REVERSE_PENNY_DROP_CREATED' before trusting id/upiLink
   */
  async createRPDRequest(applicationId: string): Promise<{
    rpdId: string;
    upiLink: string;
    qrCode: string;
  }> {
    console.log('[SetuClient] Creating RPD request for application:', applicationId);

    // TODO: Replace with real Setu BAV RPD API call
    return {
      rpdId: `RPD_${applicationId}_${Date.now()}`,
      upiLink: `upi://pay?pa=merchant@bank&pn=Merchant&am=1.00&cu=INR&tn=RPD_${applicationId}`,
      // TODO: Generate base64 QR PNG from upiLink server-side (e.g. via `qrcode` npm package)
      qrCode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    };
  }

  /**
   * Mock RPD status check
   */
  async getRPDStatus(rpdId: string): Promise<{
    status: 'PENDING' | 'SUCCESS' | 'FAILURE';
    bankDetails?: {
      accountNumber: string;
      ifsc: string;
      accountHolderName: string;
      branch: string;
      vpa: string;
    };
  }> {
    console.log('[SetuClient] Checking RPD status for:', rpdId);

    return {
      status: 'SUCCESS',
      bankDetails: {
        accountNumber: '1234567890',
        ifsc: 'SBIN0001234',
        accountHolderName: 'JOHN DOE',
        branch: 'MUMBAI MAIN',
        vpa: 'john.doe@okaxis',
      },
    };
  }
}
