import { KraErrorCode } from '../enums/KYCEnums';

/**
 * Typed error thrown by KRA provider clients.
 *
 * Vendors must throw this (not a plain Error) from their `parseGetKra*Response`
 * methods so the service layer can distinguish expected KRA outcomes from
 * unexpected infrastructure failures:
 *
 *   throw new KraError(KraErrorCode.NO_RECORD);
 *   throw new KraError(KraErrorCode.PAN_DOB_MISMATCH);
 *   throw new KraError(KraErrorCode.KRA_REJECTED, kraData.errorDescription);
 *
 * Any other thrown value (plain Error, Axios error, etc.) is treated as an
 * unexpected infrastructure failure and propagated to the caller as a 500.
 */
export class KraError extends Error {
  public readonly code: KraErrorCode;

  constructor(code: KraErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'KraError';
    this.code = code;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, KraError);
    }
  }
}
