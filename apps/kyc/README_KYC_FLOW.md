# Complete KYC and Onboarding Flow - TypeScript Implementation

This is a complete implementation of the KYC and onboarding flow based on the Go onboarding-service, now available in TypeScript.

## Overview

The KYC flow is a **linear 20-step progression** that guides users through identity verification, document upload, bank verification, and e-signing processes.

## Flow Steps

```
1. Mobile Verification (OTP)
2. Email Verification (OTP + Employee Assignment)
3. PAN Verification (Number-based or Image OCR)
4. Aadhaar Verification (OCR)
5. PAN Image Upload (Optional alternative)
6. Personal Details (Gender, Occupation, Segments, etc.)
7. Bank Details (Penny Drop or Reverse Penny Drop)
8. Liveness Detection (Selfie + Face Match)
9. Declaration (PEP, NRI status)
10. Signature Upload
11. Nominee Details (Optional, up to 3)
12. Income Proof (Required for F&O segment)
13. E-Sign Documents
14. E-Sign Completed
15. Verification Pending
16. Verified
17. Re-verification
18. Modification
19. User Setup
20. Completed
```

## API Endpoints

### Authentication

- `POST /login` - Login with mobile number
- `POST /resend-mobile-otp` - Resend mobile OTP
- `POST /verify/mobile-otp` - Verify mobile OTP
- `POST /add-email` - Add user email
- `POST /verify-email` - Verify email OTP

### PAN Verification

- `POST /onboarding/user/pan-number` - Verify PAN with DOB
- `POST /onboarding/user/pan-proof-upload` - Upload PAN image for OCR
- `POST /onboarding/user/confirm-pan` - Confirm PAN details

### Aadhaar Verification

- `POST /onboarding/user/aadhaar-card` - Upload Aadhaar front & back

### Personal Information

- `POST /onboarding/user/personal-details` - Submit personal details

### Bank Verification

- `POST /onboarding/user/add-bank-account` - Penny drop verification
- `POST /onboarding/user/rpd-verification` - Create Reverse Penny Drop request
- `GET /onboarding/user/rpd-verification` - Get RPD status

### Workflows

- `POST /onboarding/user/initiate-workflow/:workflow` - Initiate SELFIE/SEBI/AADHAAR workflow
- `POST /onboarding/user/verify-workflow/:workflow` - Verify workflow completion

### Declaration & Signature

- `POST /onboarding/user/declaration` - Update declaration info
- `POST /onboarding/user/add-signature` - Upload signature

### Nominee

- `POST /onboarding/user/add-nominee` - Add nominee (max 3)
- `POST /onboarding/user/skip-nominee` - Skip nominee step

### Income Proof

- `POST /onboarding/user/income-proof` - Setup income proof (Account Aggregator)

### E-Sign

- `POST /onboarding/user/e-sign-documents` - Generate E-Sign request
- `POST /onboarding/user/initiate-verification` - Verify E-Sign completion

### Status

- `GET /onboarding/user` - Get current application status
- `GET /onboarding/user/application/:applicationId` - Get specific application

## Mock Clients

All third-party integrations are implemented as mock clients:

### 1. **DigioClient** - Document Verification & E-Signing

- PAN card OCR
- Aadhaar card OCR
- Face matching & liveness detection
- E-Sign document generation
- CKYC data retrieval
- Workflow management

### 2. **SetuClient** - PAN Database & Account Aggregator

- PAN details lookup
- Aadhaar seeding status
- Account Aggregator consent management
- Financial data retrieval
- Reverse Penny Drop (RPD)

### 3. **KRAClient** - KYC Records

- PAN existence check
- Comprehensive KYC details retrieval

### 4. **ProteanClient** - PAN Verification

- Official PAN verification
- DOB and name validation

### 5. **BankClient** - Banking Operations

- IFSC lookup
- Bank name and branch details
- Fuzzy name matching

### 6. **StorageClient** - Document Storage

- S3-like object storage
- Document upload/download
- Bucket management

### 7. **MapboxClient** - Geolocation

- Reverse geocoding
- Address from coordinates

### 8. **NotificationClient** - Communications

- Email sending
- SMS sending

## Key Features

### Step Validation

Every API call validates that the user is on the correct step before proceeding:

```typescript
const stepValidation = validateStep(currentStep, requestedStep);
if (!stepValidation.valid) {
  return { success: false, message: stepValidation.error };
}
```

### Business Rules

1. **Age Validation**: Must be 18+ (checked from DOB)
2. **PAN-Aadhaar Linking**: Mandatory validation via Setu & Protean
3. **Bank Verification**:
   - Max 5 attempts
   - Minimum name match score: 50%
4. **Face Matching**: Minimum confidence score: 75%
5. **E-Sign Prerequisites**:
   - Email verified ✓
   - PAN verified ✓
   - Bank verified ✓
   - Signature uploaded ✓
   - Income proof (if F&O segment) ✓
6. **Income Proof**: Required only for F&O segments
7. **Nominee**: Optional, up to 3 nominees

### Security

- JWT-based authentication
- Token expiry: 7 days for session, 5 minutes for OTP
- Rate limiting on OTP requests
- Step-based access control

## Database Schema

The `Applications` entity stores all KYC information:

```typescript
{
  id: string (UUID)
  phone: string
  email: string
  pan: string
  name: string
  dateOfBirth: Date
  currentStep: string
  nextStep: string

  // Verification flags
  isPanVerified: boolean
  isEmailVerified: boolean
  isBankAccountVerified: boolean
  isIncomeProofVerified: boolean
  eSignatureCompleted: boolean

  // Personal details
  gender, maritalStatus, occupation
  incomeSegment, tradingExperience
  segments: string[]

  // Bank details
  accounts: BankAccount[]
  bankVerificationAttempts: number

  // KYC data
  cvlKraData: JSONB
  ckycData: JSONB

  // Documents & verification
  signature: string (base64)
  faceMatchScore: number
  location: JSONB
  nominees: JSONB[]

  // Timestamps
  createdAt, updatedAt, verifiedAt, eSignedAt
}
```

## Configuration

Environment variables required:

```env
JWT_SECRET=your-secret-key
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
```

## Testing

All mock clients return successful responses by default. Modify the mock implementations in `/src/client/` to test different scenarios:

- Failed verifications
- Mismatched data
- Timeout scenarios
- Rate limiting

## Migration from Go Service

Key architectural changes:

1. **TypeORM** instead of sqlc/pgx
2. **TypeDI** for dependency injection
3. **routing-controllers** for decorators
4. **Redis** for caching (same as Go)
5. **Mock clients** instead of real integrations (for testing)

## Next Steps

To integrate real third-party services:

1. Replace mock implementations in `/src/client/` with actual API calls
2. Add proper error handling for network failures
3. Implement retry logic with exponential backoff
4. Add webhook handlers for async callbacks (Setu, Digio)
5. Set up proper logging and monitoring
6. Add rate limiting middleware
7. Implement worker queues for long-running operations

## Development

```bash
# Install dependencies
npm install

# Run migrations
npm run migration:run:kyc

# Start development server
npm run dev

# Run tests
npm test
```

## Architecture

```
src/
├── Entity/           # TypeORM entities
├── enums/           # TypeScript enums
├── interfaces/      # TypeScript interfaces
├── client/          # Third-party mock clients
├── services/        # Business logic
├── controllers/     # API endpoints
├── utils/           # Helper functions
├── middlewares/     # Express middlewares
└── migrations/      # Database migrations
```

## Support

For questions or issues, refer to the original Go implementation in `/onboarding-service/`.
