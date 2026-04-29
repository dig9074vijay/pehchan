/**
 * ReKYC Types
 */

export interface IncomeDeclarationRequest {
  currentIncome: string;
  incomeChanged: boolean;
  documentType?: string;
  document?: Buffer;
}

export interface IncomeNoChangeRequest {
  noChangeConsent: boolean;
  currentIncome: string;
}
