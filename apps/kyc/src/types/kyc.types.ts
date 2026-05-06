/**
 * KYC Core Types & Entities
 */

import {
  Gender,
  MaritalStatus,
  Occupation,
  Income,
  TradingExperience,
  Segment,
  AccountType,
  NomineeRelation,
  NomineeTitle,
} from '../enums/KYCEnums';

export interface Address {
  address: string;
  localityOrPostOffice: string;
  districtOrCity: string;
  state: string;
  pincode: string;
}

export interface BankAccount {
  bank: string;
  branch: string;
  address: string;
  accountType: AccountType;
  accountNumber: string;
  ifsc: string;
  micr: string;
  pincode: string;
  accountHolderName: string;
  vpa?: string;
  verifiedAt?: Date;
}

export interface Location {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface PANVerificationRequest {
  pan: string;
  dateOfBirth: string;
  fullName?: string;
}

export interface PersonalDetails {
  gender: Gender;
  maritalStatus: MaritalStatus;
  occupation: Occupation;
  incomeSegment: Income;
  tradingExperience: TradingExperience;
  segments: Segment[];
  fatherName?: string;
  motherName?: string;
  spouseName?: string;
}

export interface Declaration {
  politicallyExposed: boolean;
  nri: boolean;
  contractNotePreference: 'electronic' | 'physical';
  regulatoryActions: boolean;
  settlementTimeFrame: number;
  nationality?: string;
}

export interface DeclarationRequest {
  politicallyExposed: boolean;
  nri: boolean;
}

export interface FullDeclarationRequest extends DeclarationRequest {
  contractNotePreference: string;
  regulatoryActions: boolean;
  settlementTimeFrame: number;
}

export interface Nominee {
  title: NomineeTitle;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  relation: NomineeRelation;
  line1: string;
  line2?: string;
  pincode: string;
  city: string;
  state: string;
  country: string;
  sharePercentage: number;
  documentType: string;
  documentNumber: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianAddress?: string;
  guardianCity?: string;
  guardianState?: string;
  guardianPincode?: string;
  guardianRelation?: string;
}

export interface BankVerificationRequest {
  accountNumber: string;
  ifsc: string;
  accountHolderName: string;
  accountType: AccountType;
}

export interface BankAccountRequest {
  accountNumber: string;
  ifsc: string;
  accountHolderName: string;
  accountType: string;
}

export interface WorkflowRequest {
  workflow: string;
  requestId?: string;
}

export interface WorkflowVerificationRequest {
  requestId: string;
}

export interface DigioOCRResponse {
  verified: boolean;
  idType: string;
  idNumber: string;
  dob: string;
  fathersName: string;
  name: string;
  errorMessage?: string;
}

export interface SetuPANResponse {
  pan: string;
  fullName: string;
  category: string;
  aadhaarSeedingStatus: string;
  lastUpdatedOn: string;
}

export interface KRAData {
  name: string;
  panNumber: string;
  dateOfBirth: string;
  fatherName: string;
  gender: string;
  maritalStatus: string;
  occupation: string;
  income: string;
  currentAddress: Address;
  permanentAddress: Address;
  email: string;
  phone: string;
  nationality: string;
}

export interface CKYCData {
  ckycNumber: string;
  name: string;
  panNumber: string;
  dateOfBirth: string;
  aadhaarNumber: string;
  address: Address;
  photoUrl?: string;
  signatureUrl?: string;
}

export interface RPDRequest {
  applicationId: string;
  accountNumber: string;
  ifsc: string;
  accountHolderName: string;
}

export interface RPDResponse {
  rpdId: string;
  upiLink: string;
  qrCode: string;
  status: string;
}

export interface ESignRequest {
  applicationId: string;
  dateOfBirth: string;
  location: Location;
}

export interface IncomeProofRequest {
  documentType?: string;
  skipIncomeProof?: boolean;
  useAccountAggregator?: boolean;
  password?: string;
  fileBuffer?: Buffer;
}

export interface ModificationRequest {
  type: string;
  description: string;
  document?: Buffer;
}
