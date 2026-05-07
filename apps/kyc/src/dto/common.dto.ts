import { IsString, IsNotEmpty, Length, IsEmail, IsOptional, IsBoolean, IsNumber, IsObject, ValidateNested, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Authentication DTOs
 */
export class LoginCredentials {
  @IsString()
  @IsNotEmpty()
  @Length(10, 10, { message: 'Phone number must be exactly 10 digits' })
  phone!: string;
}

export class OTPVerificationRequest {
  @IsString()
  @IsNotEmpty()
  mobile!: string;

  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'OTP must be exactly 6 digits' })
  otp!: string;
}

export class EmailRequest {
  @IsEmail()
  @IsNotEmpty()
  email!: string;
}

export class EmailVerificationRequest {
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  otp!: string;
}

/**
 * PAN Verification DTOs
 */
export class PANVerificationRequest {
  @IsString()
  @IsNotEmpty()
  @Length(10, 10, { message: 'PAN must be exactly 10 characters' })
  pan!: string;

  @IsString()
  @IsNotEmpty()
  dateOfBirth!: string;

  @IsOptional()
  @IsString()
  fullName?: string;
}

export class OTPVerifiedUser {
  @IsString()
  id!: string;

  @IsString()
  @IsOptional()
  userId?: string;

  @IsString()
  phone!: string;

  @IsString()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  pan?: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  fullName?: string;

  @IsDate()
  @IsOptional()
  dateOfBirth?: Date;

  @IsString()
  @IsOptional()
  fatherName?: string;

  @IsString()
  @IsOptional()
  motherName?: string;

  @IsString()
  @IsOptional()
  spouseName?: string;

  @IsString()
  @IsOptional()
  gender?: string;

  @IsString()
  @IsOptional()
  maritalStatus?: string;

  @IsString()
  @IsOptional()
  occupation?: string;

  @IsString()
  currentStep!: string;

  @IsString()
  nextStep!: string;

  @IsString()
  @IsOptional()
  incomeSegment?: string;

  @IsString()
  @IsOptional()
  tradingExperience?: string;

  @IsOptional()
  segments?: string[];

  @IsBoolean()
  @IsOptional()
  politicallyExposed?: boolean;

  @IsBoolean()
  @IsOptional()
  nonResidentialIndian?: boolean;

  @IsString()
  @IsOptional()
  nationality?: string;

  @IsString()
  @IsOptional()
  contractNotePreference?: string;

  @IsString()
  @IsOptional()
  settlementTimeFrame?: string;

  @IsOptional()
  accounts?: any[];

  @IsOptional()
  currentAadhaarAddress?: any;

  @IsOptional()
  permanentAadhaarAddress?: any;

  @IsOptional()
  location?: any;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  kraFetchStatus?: string;

  @IsBoolean()
  @IsOptional()
  kraEsignRequired?: boolean;

  @IsBoolean()
  @IsOptional()
  isPanVerified?: boolean;

  @IsBoolean()
  @IsOptional()
  isEmailVerified?: boolean;

  @IsBoolean()
  @IsOptional()
  isBankAccountVerified?: boolean;

  @IsBoolean()
  @IsOptional()
  isIncomeProofVerified?: boolean;

  @IsBoolean()
  isApplicationCompleted!: boolean;

  @IsString()
  @IsOptional()
  panVerificationMode?: string;

  @IsString()
  @IsOptional()
  incomeProofDocumentType?: string;

  @IsString()
  @IsOptional()
  accountVerificationMode?: string;

  @IsString()
  @IsOptional()
  bankAccountNumber?: string;

  @IsString()
  @IsOptional()
  bankIfscCode?: string;

  @IsString()
  @IsOptional()
  bankBranch?: string;

  @IsNumber()
  @IsOptional()
  bankVerificationAttempts?: number;

  @IsString()
  @IsOptional()
  rpdId?: string;

  @IsString()
  @IsOptional()
  rpdStatus?: string;

  @IsString()
  @IsOptional()
  displayName?: string;

  @IsString()
  @IsOptional()
  aadhaarNumber?: string;

  @IsBoolean()
  @IsOptional()
  signatureUploaded?: boolean;

  @IsBoolean()
  @IsOptional()
  eSignatureCompleted?: boolean;

  @IsString()
  @IsOptional()
  dpId?: string;

  @IsOptional()
  nominees?: any[];

  @IsOptional()
  workflowData?: any;

  @IsOptional()
  rejectedSteps?: any;

  @IsString()
  @IsOptional()
  ucc?: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsDate()
  @IsOptional()
  createdAt?: Date;

  @IsDate()
  @IsOptional()
  updatedAt?: Date;
}

/**
 * Personal Details DTOs
 */
export class PersonalDetails {
  @IsString()
  @IsNotEmpty()
  gender!: string;

  @IsString()
  @IsNotEmpty()
  maritalStatus!: string;

  @IsString()
  @IsNotEmpty()
  occupation!: string;

  @IsString()
  @IsNotEmpty()
  incomeSegment!: string;

  @IsString()
  @IsNotEmpty()
  tradingExperience!: string;

  @IsNotEmpty()
  segments!: string[];

  @IsOptional()
  @IsString()
  fatherName?: string;

  @IsOptional()
  @IsString()
  motherName?: string;

  @IsOptional()
  @IsString()
  spouseName?: string;
}

/**
 * Declaration DTOs
 */
export class DeclarationRequest {
  @IsBoolean()
  politicallyExposed!: boolean;

  @IsBoolean()
  nri!: boolean;
}

export class FullDeclarationRequest extends DeclarationRequest {
  @IsString()
  @IsNotEmpty()
  contractNotePreference!: string;

  @IsBoolean()
  regulatoryActions!: boolean;

  @IsNumber()
  settlementTimeFrame!: number;
}

/**
 * Bank Verification DTOs
 */
export class BankAccountRequest {
  @IsString()
  @IsNotEmpty()
  accountNumber!: string;

  @IsString()
  @IsNotEmpty()
  @Length(11, 11, { message: 'IFSC must be exactly 11 characters' })
  ifsc!: string;

  @IsString()
  @IsNotEmpty()
  accountHolderName!: string;

  @IsString()
  @IsNotEmpty()
  accountType!: string;
}

/**
 * Workflow DTOs
 */
export class WorkflowVerificationRequest {
  @IsString()
  @IsNotEmpty()
  workflow!: string;

  @IsOptional()
  @IsString()
  requestId?: string;
}

/**
 * Location DTOs
 */
export class LocationRequest {
  @IsNumber()
  latitude!: number;

  @IsNumber()
  longitude!: number;

  @IsNumber()
  accuracy!: number;
}

/**
 * Response DTOs matching actual API responses
 */

// Login response - returns token and message
export class LoginResponse {
  @IsString()
  token!: string;

  @IsString()
  message!: string;
}

// Standard response with user object
export class UserResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => OTPVerifiedUser)
  user?: OTPVerifiedUser;
}

// Standard response with data object
export class DataResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @IsObject()
  data?: any;
}

// Simple success/error response
export class SimpleResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;
}

// OTP verification success response
export class OTPVerifiedResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @ValidateNested()
  @Type(() => OTPVerifiedUser)
  user!: OTPVerifiedUser;

  @IsString()
  token!: string;
}

// Legacy - keeping for backward compatibility
export class SuccessResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  data?: any;
}

export class ErrorResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  error?: string;
}

// ---------------------------------------------------------------------------
// Digilocker / Address Fetch DTOs
// ---------------------------------------------------------------------------

export class DigilockerStartRequest {
  @IsString()
  @IsNotEmpty()
  referenceId!: string;

  @IsString()
  @IsNotEmpty()
  redirectURL!: string;

  @IsString()
  @IsOptional()
  useCustomAuthFlow?: 'yes' | 'no';

  @IsString()
  @IsOptional()
  usePinlessAuth?: 'yes' | 'no';

  @IsString()
  @IsOptional()
  flow?: 'signin' | 'signup';
}

export class DigilockerAadhaarDetailsRequest {
  @IsString()
  @IsNotEmpty()
  referenceId!: string;

  @IsString()
  @IsOptional()
  aadhaarFile?: 'yes' | 'no';
}
