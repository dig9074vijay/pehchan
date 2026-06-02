import { Service } from 'typedi';
import { BaseBankUtilityClient, BankVerifyProviderConfig } from '../base/BaseBankUtilityClient';
import { HttpRequest } from '../../interfaces/HttpRequest';
import { HttpMethod } from '../../enums/HttpEnums';
import { BANK_VERIFICATION_CONFIG } from '../../config/bankVerificationConfig';
import type { RpdCreateResult, RpdStatusResult, PennyDropRequest, PennyDropResult } from '../../types/bank.types';

// ---------------------------------------------------------------------------
// HyperVerge Reverse Penny Drop — Initiate Payment Links API response shape
// Docs: POST https://ind-engine.thomas.hyperverge.co/v1/reversePennyDrop
// ---------------------------------------------------------------------------

interface HyperVergeRpdCreateResponse {
  status: 'success' | 'failure';
  statusCode: number;
  result?: {
    verificationId: string;
    upiLink: string;
    gpay: string;
    bhim: string;
    paytm: string;
    phonePe: string;
    cred: string;
    amazonPay: string;
    mobiKwik: string;
    /** Base64-encoded QR code for result.upiLink */
    qrCode: string;
  };
  /** Present on failure responses */
  error?: string;
  message?: string;
  metaData?: {
    requestId?: string;
    transactionId?: string;
  };
}

// ---------------------------------------------------------------------------
// HyperVerge Penny Drop — Check Bank Account API response shape
// Docs: POST https://ind-engine.thomas.hyperverge.co/v1/checkBankAccount
// ---------------------------------------------------------------------------

interface HyperVergePennyDropResponse {
  status: 'success' | 'failure';
  statusCode: string;
  result?: {
    /** Result of the transaction (e.g., "Transaction Successful", "Account is blocked") */
    bankResponse: string;
    /** IFSC code of the bank account */
    ifsc: string;
    /** Account number */
    accountNumber: string;
    /** Account holder name as per bank records */
    accountName: string;
    /** Transaction status: true if successful, false if failed */
    bankTxnStatus: boolean;
  };
  /** Error message for failure responses */
  error?: string;
}

// ---------------------------------------------------------------------------
// HyperVerge Reverse Penny Drop — Retrieve Bank Details API response shape
// Docs: POST https://ind-engine.thomas.hyperverge.co/v1/rpdGetDetails
// ---------------------------------------------------------------------------

interface HyperVergeRpdStatusResponse {
  status: 'success' | 'failure';
  statusCode: number;
  /** Present when outer status is "success" and the payment completed */
  result?: {
    /** "Success" on completed payment */
    status: string;
    bankAccount: string;
    ifsc: string;
    /** UPI ID used by the payer */
    upi: string;
    nameAtBank: string;
    verificationId: string;
    utr?: string;
    addedOn?: string;
    processedOn?: string;
    pennyCollectedOn?: string;
    reversalStatus?: string;
    accountType?: string;
  };
  /**
   * Present on failure/error responses.
   * Plain string for generic errors (e.g. "Bad request").
   * Object with nested `status` for payment/expiry failures.
   */
  error?:
    | string
    | {
        message?: string;
        verificationId?: string;
        referenceId?: string;
        /** "FAILURE" | "EXPIRED" | "CREATED" | … */
        status?: string;
        addedOn?: string;
        processedOn?: string;
      };
  /** Present on auth failures (401) */
  message?: string;
  metaData?: {
    requestId?: string;
    transactionId?: string;
  };
}

const HYPERVERGE_RPD_VENDOR = 'yesBankRPD';

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

@Service()
export class HyperVergeBankUtilityClient extends BaseBankUtilityClient {
  /**
   * IMPORTANT: only static, non-changing values here.
   * The axios instance is cached for the lifetime of this singleton.
   */
  protected config: BankVerifyProviderConfig = {
    name: 'HyperVerge',
    baseUrl: 'https://ind-engine.thomas.hyperverge.co',
    endPoints: {
      createRpd: '/v1/reversePennyDrop',
      getRpdStatus: '/v1/rpdGetDetails',
      pennyDrop: '/v1/checkBankAccount',
    },
    headers: {
      appId: BANK_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_ID,
      appKey: BANK_VERIFICATION_CONFIG.HYPERVERGE.CLIENT_SECRET,
      'Content-Type': 'application/json',
    },
    logPrefix: 'HyperVergeBankUtilityClient',
  };

  protected buildCreateRpdRequest(request: HttpRequest, applicationId: string): HttpRequest {
    request.method = HttpMethod.POST;
    request.headers = { ...request.headers, transactionId: applicationId };
    const payload = { rpdVendor: HYPERVERGE_RPD_VENDOR };
    (request as HttpRequest & { body?: unknown }).body = payload;
    request.data = payload;
    return request;
  }

  protected parseCreateRpdResponse(data: unknown): RpdCreateResult {
    const res = data as HyperVergeRpdCreateResponse;

    if (res.status !== 'success' || !res.result) {
      throw new Error(`HyperVerge RPD creation failed (${res.statusCode}): ${res.error ?? res.message ?? 'unknown error'}`);
    }

    return {
      rpdId: res.result.verificationId,
      upiLink: res.result.upiLink,
      qrCode: res.result.qrCode,
      gpay: res.result.gpay,
      bhim: res.result.bhim,
      paytm: res.result.paytm,
      phonePe: res.result.phonePe,
      cred: res.result.cred,
      amazonPay: res.result.amazonPay,
      mobiKwik: res.result.mobiKwik,
    };
  }

  protected buildGetRpdStatusRequest(request: HttpRequest, applicationId: string, rpdId: string): HttpRequest {
    request.method = HttpMethod.POST;
    request.headers = { ...request.headers, transactionId: applicationId };
    request.data = {
      verificationId: rpdId,
      rpdVendor: HYPERVERGE_RPD_VENDOR,
    };
    return request;
  }

  protected parseGetRpdStatusResponse(data: unknown): RpdStatusResult {
    const res = data as HyperVergeRpdStatusResponse;

    console.log(`[${this.config.logPrefix}] RPD status response: ${JSON.stringify(res)}`);
    // Infrastructure / auth failures — throw so the service can handle them
    if (res.statusCode === 401 || res.statusCode === 403 || res.statusCode === 500) {
      const msg = typeof res.error === 'string' ? res.error : (res.message ?? `HTTP ${res.statusCode}`);
      throw new Error(`HyperVerge RPD status request failed (${res.statusCode}): ${msg}`);
    }

    // SUCCESS — payment completed, full bank data is present
    if (res.status === 'success' && res.result) {
      return {
        providerStatus: 'SUCCESS',
        bankData: {
          payerVpa: res.result.upi ?? '',
          // bankName / branch / address / micr are NOT returned by this API;
          // the service resolves them via IFSC lookup.
          bankName: '',
          branch: '',
          address: '',
          ifsc: res.result.ifsc ?? '',
          accountNumber: res.result.bankAccount ?? '',
          accountHolderName: res.result.nameAtBank ?? '',
          accountType: res.result.accountType ?? 'SAVINGS',
          micr: '',
        },
      };
    }

    // FAILURE / EXPIRED — payment definitively failed
    if (typeof res.error === 'object' && res.error !== null) {
      const errStatus = res.error.status ?? '';
      const providerStatus = errStatus === 'FAILURE' ? 'FAILURE' : errStatus === 'EXPIRED' ? 'EXPIRED' : 'PENDING';
      return { providerStatus };
    }

    // Generic bad request / in-progress / any other case — treat as pending
    return { providerStatus: 'PENDING' };
  }

  protected buildPennyDropRequest(request: HttpRequest, applicationId: string, pennyDropReq: PennyDropRequest): HttpRequest {
    request.method = HttpMethod.POST;
    request.headers = { ...request.headers, transactionId: applicationId };
    // HyperVerge checkBankAccount API only requires IFSC and account number
    // The account holder name is returned by the API, not sent in the request
    request.data = {
      ifsc: pennyDropReq.beneficiaryIfsc,
      accountNumber: pennyDropReq.beneficiaryAccountNo,
      strictValidation: 'no', // Set to 'yes' to fail for blocked/overseas accounts without names
    };
    return request;
  }

  protected parsePennyDropResponse(data: unknown): PennyDropResult {
    const res = data as HyperVergePennyDropResponse;

    // Handle failure responses (400, 422, 500 errors)
    if (res.status === 'failure') {
      throw new Error(`HyperVerge Penny Drop failed (${res.statusCode}): ${res.error ?? 'unknown error'}`);
    }

    // Handle success response without result (should not happen, but defensive)
    if (!res.result) {
      throw new Error(`HyperVerge Penny Drop returned success without result data`);
    }

    // Success response with result — check bankTxnStatus for transaction success
    // bankResponse can be "Transaction Successful" (success) or "Account is blocked" (failure)
    // bankTxnStatus: true = transaction succeeded, false = transaction failed (blocked/overseas/etc.)
    return {
      verified: res.result.bankTxnStatus === true,
      beneficiaryNameWithBank: res.result.accountName,
      verifiedAt: new Date(),
      transactionId: undefined, // HyperVerge checkBankAccount API doesn't return transaction ID
    };
  }
}
