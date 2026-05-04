/**
 * Domain types for Bank Utility operations
 */

/** Result returned after successfully creating a Reverse Penny Drop request */
export interface RpdCreateResult {
  /** Provider-assigned unique ID for this RPD transaction (use for Retrieve Bank Details call) */
  rpdId: string;
  /** Generic UPI intent link — user selects their preferred UPI app */
  upiLink: string;
  /** Base64-encoded QR code for the upiLink — display for scan-to-pay */
  qrCode: string;
  /** App-specific deep links */
  gpay: string;
  bhim: string;
  paytm: string;
  phonePe: string;
  cred: string;
  amazonPay: string;
  mobiKwik: string;
}

/** Bank account data returned by the provider after a successful/attempted RPD payment */
export interface RpdBankData {
  payerVpa: string;
  bankName: string;
  branch: string;
  address: string;
  ifsc: string;
  accountNumber: string;
  accountHolderName: string;
  /** Defaults to SAVINGS when the provider omits it */
  accountType: string;
  /** May be resolved from IFSC lookup rather than returned directly by the provider */
  micr: string;
}

/** Result returned by getRpdStatus */
export interface RpdStatusResult {
  /** Raw status string from the provider — used for status mapping in the service layer */
  providerStatus: string;
  /** Present when the provider has bank account data (even on failure) */
  bankData?: RpdBankData;
}

/** Request payload for penny drop verification */
export interface PennyDropRequest {
  beneficiaryAccountNo: string;
  beneficiaryIfsc: string;
  beneficiaryName: string;
  beneficiaryAccountType: string;
  beneficiaryVpa?: string;
}

/** Result returned after penny drop verification */
export interface PennyDropResult {
  /** Whether the bank account was successfully verified */
  verified: boolean;
  /** Account holder name as per bank records */
  beneficiaryNameWithBank: string;
  /** Timestamp of verification */
  verifiedAt: Date;
  /** Provider-specific transaction ID */
  transactionId?: string;
}
