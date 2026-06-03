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
  phone!: string;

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

  @IsOptional()
  @IsString()
  name?: string;
}

export class GoogleSSOEmailRequest {
  @IsString()
  @IsNotEmpty()
  idToken!: string;

  @IsOptional()
  @IsString()
  name?: string;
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
  nextStep?: string;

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
  beneficiaryAccount!: string;

  @IsString()
  @IsNotEmpty()
  @Length(11, 11, { message: 'IFSC must be exactly 11 characters' })
  beneficiaryIFSC!: string;

  @IsString()
  @IsNotEmpty()
  beneficiaryName!: string;

  @IsString()
  @IsNotEmpty()
  beneficiaryAccountType!: string;
}

/**
 * RPD (Rapid Penny Drop) DTOs
 */
export class RPDCreateData {
  @IsString()
  id!: string;

  @IsString()
  intentLink!: string;

  @IsString()
  @IsOptional()
  qrCode?: string;

  @IsOptional()
  @IsObject()
  labels?: Record<string, any>;
}

export class RPDCreateResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RPDCreateData)
  data?: RPDCreateData;
}

export class RPDStatusData {
  @IsString()
  status!: 'PENDING' | 'SUCCESS' | 'FAILURE';

  @IsString()
  @IsOptional()
  recommended?: 'rpd' | 'penny_drop';

  @IsOptional()
  @IsObject()
  labels?: Record<string, any>;
}

export class RPDStatusResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RPDStatusData)
  data?: RPDStatusData;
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

  @IsOptional()
  @IsObject()
  data?: any;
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

/** Data returned by POST /digilocker/start */
export class DigilockerStartData {
  @IsString()
  url!: string;

  @IsString()
  referenceId!: string;
}

export class DigilockerStartResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => DigilockerStartData)
  data?: DigilockerStartData;
}

/** Data returned by GET /digilocker/aadhaar-details */
export class DigilockerAadhaarDetailsData {
  @IsString()
  name!: string;

  @IsString()
  dob!: string;

  @IsString()
  address!: string;

  @IsString()
  maskedAadhaarNumber!: string;

  @IsString()
  photo!: string;

  @IsString()
  @IsOptional()
  aadhaarFile?: string;

  @IsString()
  @IsOptional()
  xmlAadhaarFile?: string;
}

export class DigilockerAadhaarDetailsResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => DigilockerAadhaarDetailsData)
  data?: DigilockerAadhaarDetailsData;
}

// Income Proof DTOs
// ---------------------------------------------------------------------------

/** Data returned by POST /income-proof when useAccountAggregator=true */
export class IncomeProofAAConsentData {
  @IsString()
  redirectionUrl!: string;

  @IsString()
  @IsOptional()
  id?: string;
}

export class IncomeProofAAConsentResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => IncomeProofAAConsentData)
  data?: IncomeProofAAConsentData;
}

/** Data returned by POST /income-proof/financial-data */
export class FinancialDataRequestData {
  @IsString()
  sessionId!: string;

  @IsString()
  consentStatus!: string;
}

export class FinancialDataRequestResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => FinancialDataRequestData)
  data?: FinancialDataRequestData;
}

/** Single account entry returned by GET /income-proof/status */
export class FIAccountEntry {
  @IsString()
  linkRefNumber!: string;

  @IsString()
  status!: string;

  @IsOptional()
  data?: Record<string, unknown>;
}

/** Data returned by GET /income-proof/status */
export class IncomeProofStatusData {
  /** One of: PENDING, READY, FAILED */
  @IsString()
  fiRequestStatus!: string;

  @ValidateNested({ each: true })
  @Type(() => FIAccountEntry)
  accounts!: FIAccountEntry[];

  @IsBoolean()
  isVerified!: boolean;

  @IsOptional()
  @IsObject()
  verificationFailure?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  manualUpload?: Record<string, unknown>;
}

export class IncomeProofStatusResponse {
  @IsBoolean()
  success!: boolean;

  @IsString()
  message!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => IncomeProofStatusData)
  data?: IncomeProofStatusData;
}

// ---------------------------------------------------------------------------
// Swagger request body constants (for multipart/file upload endpoints)
// ---------------------------------------------------------------------------

export const PERSONAL_DETAILS_OPENAPI = {
  summary: 'Update personal details',
  description:
    'Update user personal information including gender, marital status, occupation, trading experience, segments, and optional family names.',
  tags: ['Profile Details'],
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['gender', 'maritalStatus', 'occupation', 'incomeSegment', 'tradingExperience', 'segments'],
          properties: {
            gender: {
              type: 'string',
              example: 'Male',
              description: 'Allowed values: Male, Female, Non binary',
            },
            maritalStatus: {
              type: 'string',
              example: 'Single',
              description: 'Allowed values: Married, Single, Others',
            },
            occupation: {
              type: 'string',
              example: 'Self Employed',
              description:
                'Allowed values: Private Sector, Public Sector, Government Service, Business, Professional, Agriculturist, Retired, Housewife, Student, Self Employed, Others',
            },
            incomeSegment: {
              type: 'string',
              example: '5-10 Lac',
              description: 'Allowed values: Below Rs 1 Lac, 1-5 Lac, 5-10 Lac, 10-25 Lac, 25 Lac-1 Cr, >1 Cr',
            },
            tradingExperience: {
              type: 'string',
              example: 'Between 1 to 2 years',
              description: 'Allowed values: No experience, Below 1 year, Between 1 to 2 years, Between 2 to 5 years, More than 5 years',
            },
            segments: {
              type: 'array',
              example: ['NSE_CM', 'NSE_FO'],
              items: {
                type: 'string',
                enum: ['NSE_CM', 'NSE_FO', 'NSE_CD', 'NSE_CO', 'BSE_CM', 'BSE_FO', 'BSE_CD', 'BSE_CO', 'MCX_COM'],
              },
            },
            fatherName: { type: 'string', example: 'RAMESH SHARMA' },
            motherName: { type: 'string', example: 'SUNITA SHARMA' },
            spouseName: { type: 'string', example: 'PRIYA SHARMA' },
          },
        },
        example: {
          gender: 'Male',
          maritalStatus: 'Single',
          occupation: 'Self Employed',
          incomeSegment: '5-10 Lac',
          tradingExperience: 'Between 1 to 2 years',
          segments: ['NSE_CM', 'NSE_FO'],
          fatherName: 'RAMESH SHARMA',
          motherName: 'SUNITA SHARMA',
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Personal details updated successfully',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              success: { type: 'boolean', example: true },
              message: { type: 'string', example: 'Details updated successfully' },
              user: {
                type: 'object',
                properties: {
                  id: { type: 'string', example: 'app_12345' },
                  phone: { type: 'string', example: '9876543210' },
                  email: { type: 'string', example: 'arjun@example.com' },
                  gender: { type: 'string', example: 'Male' },
                  maritalStatus: { type: 'string', example: 'Single' },
                  occupation: { type: 'string', example: 'Self Employed' },
                  incomeSegment: { type: 'string', example: '5-10 Lac' },
                  tradingExperience: { type: 'string', example: 'Between 1 to 2 years' },
                  segments: { type: 'array', items: { type: 'string' }, example: ['NSE_CM', 'NSE_FO'] },
                  fatherName: { type: 'string', example: 'RAMESH SHARMA' },
                  motherName: { type: 'string', example: 'SUNITA SHARMA' },
                  currentStep: { type: 'string', example: 'personal_details' },
                  nextStep: { type: 'string', example: 'bank_details' },
                },
              },
            },
          },
          example: {
            success: true,
            message: 'Details updated successfully',
            user: {
              id: 'app_12345',
              phone: '9876543210',
              email: 'arjun@example.com',
              gender: 'Male',
              maritalStatus: 'Single',
              occupation: 'Self Employed',
              incomeSegment: '5-10 Lac',
              tradingExperience: 'Between 1 to 2 years',
              segments: ['NSE_CM', 'NSE_FO'],
              fatherName: 'RAMESH SHARMA',
              motherName: 'SUNITA SHARMA',
              currentStep: 'personal_details',
              nextStep: 'bank_details',
            },
          },
        },
      },
    },
    400: {
      description: 'Invalid details',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              success: { type: 'boolean', example: false },
              message: { type: 'string', example: 'Invalid gender value' },
            },
          },
          example: {
            success: false,
            message: 'Invalid gender value',
          },
        },
      },
    },
  },
} as any;

export const SIGNATURE_UPLOAD_BODY = {
  required: true,
  content: {
    'multipart/form-data': {
      schema: {
        type: 'object',
        required: ['signature'],
        properties: {
          signature: {
            type: 'string',
            format: 'binary',
            description: 'Signature image file (JPG only)',
            example: 'signature.jpg',
          },
        },
      },
      examples: {
        sampleSignature: {
          summary: 'Upload a JPEG signature image',
          value: {
            signature: 'signature.jpg',
          },
        },
      },
    },
  },
} as any;

export const ADD_NOMINEE_BODY = {
  required: true,
  content: {
    'application/json': {
      schema: {
        type: 'array',
        items: {
          type: 'object',
          required: [
            'title',
            'firstName',
            'lastName',
            'phone',
            'email',
            'dateOfBirth',
            'relation',
            'line1',
            'pincode',
            'city',
            'state',
            'country',
            'sharePercentage',
            'documentType',
            'documentNumber',
          ],
          properties: {
            title: { type: 'string', example: 'MR', description: 'MR / MRS / MS / DR' },
            firstName: { type: 'string', example: 'Arjun' },
            lastName: { type: 'string', example: 'Sharma' },
            phone: { type: 'string', example: '9876543210' },
            email: { type: 'string', example: 'arjun@example.com' },
            dateOfBirth: { type: 'string', example: '1990-05-15', description: 'YYYY-MM-DD' },
            relation: { type: 'string', example: 'SPOUSE' },
            line1: { type: 'string', example: '12, MG Road' },
            line2: { type: 'string', example: 'Apartment 3B' },
            pincode: { type: 'string', example: '560001' },
            city: { type: 'string', example: 'Bengaluru' },
            state: { type: 'string', example: 'Karnataka' },
            country: { type: 'string', example: 'India' },
            sharePercentage: { type: 'number', example: 100, description: 'All nominees must total 100' },
            documentType: { type: 'string', example: 'AADHAAR' },
            documentNumber: { type: 'string', example: 'XXXX-XXXX-1234' },
            guardianName: { type: 'string', description: 'Required for minor nominees' },
            guardianPhone: { type: 'string' },
            guardianEmail: { type: 'string' },
            guardianAddress: { type: 'string' },
            guardianCity: { type: 'string' },
            guardianState: { type: 'string' },
            guardianPincode: { type: 'string' },
            guardianRelation: { type: 'string' },
          },
        },
      },
      example: [
        {
          title: 'Mr',
          firstName: 'Arjun',
          lastName: 'Sharma',
          phone: '9876543210',
          email: 'arjun.nominee@example.com',
          dateOfBirth: '1990-05-15',
          relation: 'Spouse',
          line1: '12 MG Road',
          line2: 'Apartment 3B',
          pincode: '560001',
          city: 'Bengaluru',
          state: 'Karnataka',
          country: 'India',
          sharePercentage: 100,
          documentType: 'Aadhaar',
          documentNumber: '1234',
        },
      ],
    },
  },
} as any;

// ---------------------------------------------------------------------------
// Nominee DTOs
// ---------------------------------------------------------------------------

export class NomineeRequest {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsString()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  dateOfBirth!: string;

  @IsString()
  @IsNotEmpty()
  relation!: string;

  @IsString()
  @IsNotEmpty()
  line1!: string;

  @IsOptional()
  @IsString()
  line2?: string;

  @IsString()
  @IsNotEmpty()
  pincode!: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsString()
  @IsNotEmpty()
  state!: string;

  @IsString()
  @IsNotEmpty()
  country!: string;

  @IsNumber()
  sharePercentage!: number;

  @IsString()
  @IsNotEmpty()
  documentType!: string;

  @IsString()
  @IsNotEmpty()
  documentNumber!: string;

  @IsOptional()
  @IsString()
  guardianName?: string;

  @IsOptional()
  @IsString()
  guardianPhone?: string;

  @IsOptional()
  @IsString()
  guardianEmail?: string;

  @IsOptional()
  @IsString()
  guardianAddress?: string;

  @IsOptional()
  @IsString()
  guardianCity?: string;

  @IsOptional()
  @IsString()
  guardianState?: string;

  @IsOptional()
  @IsString()
  guardianPincode?: string;

  @IsOptional()
  @IsString()
  guardianRelation?: string;
}
