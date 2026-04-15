# Use Cases of Missing APIs

## Table of Contents

1. [High Priority User APIs (10)](#high-priority-user-apis)
2. [Utility APIs (4)](#utility-apis)
3. [Webhook APIs (2)](#webhook-apis)
4. [Employee Operations (30)](#employee-operations)
5. [Re-KYC APIs (2)](#re-kyc-apis)
6. [Analytics & Admin (5)](#analytics--admin)
7. [Internal APIs (1)](#internal-apis)

---

## High Priority User APIs (10)

### 1. `POST /onboarding/user/resend-email-otp`

**Use Case:** User didn't receive email OTP or it expired  
**Business Logic:**

- Rate limited (5 attempts per 5 minutes)
- Generates new OTP and sends to user's email
- Updates OTP expiry timestamp
- Returns success/failure status

**Why Important:** Critical for user experience if email delivery fails

**Example Flow:**

```
User enters email → OTP sent but not received →
Click "Resend OTP" → New OTP generated → User receives email
```

---

### 2. `GET /onboarding/user/income-proof/:consentId`

**Use Case:** Check status of Account Aggregator consent  
**Business Logic:**

- User initiates AA flow, gets consent ID
- Poll this endpoint to check consent approval status
- Returns: PENDING, APPROVED, REJECTED, EXPIRED
- When APPROVED, triggers data fetch automatically

**Why Important:** Real-time status updates for async AA flow

**Example Flow:**

```
User redirected to AA app → Approves consent →
Returns to app → Poll this API → Shows "Processing" →
Consent approved → Fetch financial data
```

**Response:**

```json
{
  "status": "APPROVED",
  "consentId": "CONSENT_123",
  "approvedAt": "2026-04-13T10:30:00Z",
  "dataFetchStatus": "SUCCESS"
}
```

---

### 3. `POST /onboarding/user/modification/details`

**Use Case:** User needs to update details after submission  
**Business Logic:**

- Submitted incorrect name/DOB/address
- Employee marks step for re-submission
- User can update specific fields
- Requires employee approval before acceptance

**Why Important:** Error correction without restarting entire flow

**Request:**

```json
{
  "type": "BANK_MODIFICATION",
  "description": "Wrong IFSC code entered",
  "newAccountNumber": "9876543210",
  "newIfsc": "HDFC0001234"
}
```

---

### 4. `POST /onboarding/user/modification/document`

**Use Case:** Upload new/corrected documents  
**Business Logic:**

- Pan card image unclear/rejected
- Aadhaar photo mismatch
- Upload new document version
- Employee reviews and approves/rejects

**Why Important:** Document re-upload without starting over

**Use Case Example:**

```
Employee rejects PAN image (blur) → User notified →
Upload new PAN image → Employee reviews → Approved
```

---

### 5. `POST /onboarding/user/set-previous`

**Use Case:** Navigate back to previous step  
**Business Logic:**

- User made a mistake in current step
- Can go back one step (not multiple)
- Step validation ensures data consistency
- Cannot go back from certain steps (e.g., e-signed)

**Why Important:** UX improvement - allow corrections

**Request:**

```json
{
  "applicationId": "APP_123"
}
```

**Response:**

```json
{
  "currentStep": "personal_details",
  "previousStep": "pan_verification",
  "canGoBack": true
}
```

---

### 6. `POST /onboarding/logout`

**Use Case:** User logs out, clears session  
**Business Logic:**

- Invalidates JWT token
- Clears Redis cache for application
- Logs logout event for audit
- Returns success confirmation

**Why Important:** Security and session management

**Request:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### 7. `POST /onboarding/user/set-step` (Dev Only)

**Use Case:** Testing/debugging - manually set application step  
**Business Logic:**

- Only available in non-production environments
- Allows QA to test specific steps
- Bypasses step validation
- Updates currentStep and nextStep

**Why Important:** Testing without completing entire flow

**Request:**

```json
{
  "currentStep": "e_sign_documents",
  "nextStep": "e_sign_completed"
}
```

---

## Utility APIs (4)

### 8. `GET /onboarding/utils/bank`

**Use Case:** Search banks by name  
**Business Logic:**

- User starts typing bank name
- Returns list of matching banks
- Autocomplete for bank selection
- Reduces IFSC entry errors

**Why Important:** Better UX, reduce errors

**Query:** `/utils/bank?query=HDFC`

**Response:**

```json
{
  "banks": [
    {
      "name": "HDFC BANK",
      "code": "HDFC",
      "branches": 5234
    },
    {
      "name": "HDFC BANK LTD",
      "code": "HDFC",
      "branches": 5234
    }
  ]
}
```

---

### 9. `GET /onboarding/utils/bank/details/:code`

**Use Case:** Get all branches for a bank  
**Business Logic:**

- User selects "HDFC BANK"
- Show all HDFC branches in dropdown
- User picks their branch
- Auto-fills IFSC code

**Why Important:** Eliminates manual IFSC entry

**URL:** `/utils/bank/details/HDFC`

**Response:**

```json
{
  "bank": "HDFC BANK",
  "branches": [
    {
      "branch": "MUMBAI MAIN",
      "ifsc": "HDFC0000001",
      "address": "Mumbai, Maharashtra",
      "micr": "400240001"
    }
  ]
}
```

---

### 10. `POST /onboarding/utils/verify-ifsc`

**Use Case:** Validate IFSC code before submission  
**Business Logic:**

- User enters IFSC manually
- Verify it exists in database
- Return bank name, branch, address
- Show confirmation to user before proceeding

**Why Important:** Prevent invalid IFSC submissions

**Request:**

```json
{
  "ifsc": "SBIN0001234"
}
```

**Response:**

```json
{
  "valid": true,
  "bank": "STATE BANK OF INDIA",
  "branch": "MUMBAI FORT",
  "address": "Fort, Mumbai - 400001",
  "micr": "400002001",
  "city": "MUMBAI",
  "state": "MAHARASHTRA"
}
```

---

### 11. `GET /onboarding/utils/pincode/:pincode`

**Use Case:** Auto-fill address from pincode  
**Business Logic:**

- User enters pincode (400001)
- API returns city, state, district
- Auto-fills address fields
- Validates pincode exists

**Why Important:** Faster form filling, accurate addresses

**URL:** `/utils/pincode/400001`

**Response:**

```json
{
  "pincode": "400001",
  "city": "Mumbai",
  "district": "Mumbai",
  "state": "Maharashtra",
  "country": "India",
  "areas": ["Fort", "Kala Ghoda", "CST"]
}
```

---

## Webhook APIs (2)

### 12. `POST /onboarding/setu-callback`

**Use Case:** Setu Account Aggregator webhook for consent/data  
**Business Logic:**

- **Consent Notification:** User approved/rejected AA consent
  - Update consent status in database
  - If approved, trigger financial data fetch request
  - Send notification to user
- **Session Notification:** Financial data ready
  - Download transaction data from Setu
  - Validate bank account active, transactions present
  - Store raw data to S3 for audit
  - Mark income proof as verified
  - Move to next step

**Why Important:** CRITICAL - Income proof flow won't work without this

**Request (Consent):**

```json
{
  "type": "CONSENT_STATUS_UPDATE",
  "consentId": "CONSENT_123",
  "status": "APPROVED",
  "timestamp": "2026-04-13T10:30:00Z"
}
```

**Request (FI Data):**

```json
{
  "type": "FI_DATA_READY",
  "sessionId": "SESSION_456",
  "consentId": "CONSENT_123",
  "accounts": [
    {
      "accountNumber": "1234567890",
      "ifsc": "SBIN0001234",
      "accountType": "SAVINGS",
      "transactions": 45
    }
  ]
}
```

**Processing:**

1. Validate webhook signature (security)
2. Check idempotency (prevent duplicate processing)
3. Update application status
4. Store data to ClickHouse for analytics
5. Trigger next step in flow

---

### 13. `POST /onboarding/setu-rpd-callback`

**Use Case:** Setu Reverse Penny Drop completion webhook  
**Business Logic:**

- User scans UPI QR code and pays ₹1
- Setu captures transaction details
- Webhook receives bank account info
- Validate account number, IFSC, name
- Fuzzy match account holder name with applicant
- Store account details
- Mark bank verification complete

**Why Important:** CRITICAL - RPD verification won't complete without this

**Request:**

```json
{
  "rpdId": "RPD_789",
  "status": "SUCCESS",
  "bankDetails": {
    "accountNumber": "1234567890",
    "ifsc": "SBIN0001234",
    "accountHolderName": "JOHN DOE",
    "branch": "MUMBAI MAIN",
    "vpa": "john.doe@okaxis"
  },
  "transactionDate": "2026-04-13T10:45:00Z"
}
```

**Processing:**

1. Validate webhook signature
2. Check RPD ID matches application
3. Extract bank details
4. Fuzzy match name (min 50% similarity)
5. Store bank account
6. Update bank verification status
7. Move to next step

---

## Employee Operations (30)

### Employee Authentication (3)

#### 14. `POST /onboarding/employee/login`

**Use Case:** Employee/KYC officer login  
**Business Logic:**

- Enter mobile number
- Send OTP to registered employee phone
- Validate employee exists and is active
- Different from user login (separate flow)

**Request:**

```json
{
  "mobile": "9876543210"
}
```

---

#### 15. `POST /onboarding/employee/resend-otp`

**Use Case:** Resend OTP to employee  
**Business Logic:**

- Same as user OTP resend
- Rate limited
- Employee-specific OTP channel

---

#### 16. `POST /onboarding/employee/verify/mobile-otp`

**Use Case:** Verify employee OTP and create session  
**Business Logic:**

- Validate OTP
- Check employee roles (EMPLOYEE, ANALYTICS, ADMIN)
- Generate JWT with employee permissions
- Cache employee data in Redis

**Response:**

```json
{
  "token": "eyJhbGc...",
  "employee": {
    "id": "EMP_123",
    "name": "Jane Smith",
    "roles": ["EMPLOYEE", "KYC_OFFICER"],
    "designation": "KYC Officer"
  }
}
```

---

### Employee Session (2)

#### 17. `POST /onboarding/employee/logout`

**Use Case:** Employee logout  
**Business Logic:**

- Invalidate JWT
- Clear Redis cache
- Log audit event

---

#### 18. `GET /onboarding/employee/details`

**Use Case:** Get current employee profile  
**Business Logic:**

- Return employee name, roles, designation
- Show assigned applications count
- Display employee signature status

---

### Application Management (10)

#### 19. `POST /onboarding/employee/application/update/:applicationID`

**Use Case:** Update application status after review  
**Business Logic:**

- Employee reviews application documents
- Can approve/reject specific steps
- Add comments for rejection reasons
- Notify user of status change

**Request:**

```json
{
  "action": "REJECT",
  "step": "pan_verification",
  "reason": "PAN image is blurred, please re-upload",
  "comments": "Cannot read PAN number clearly"
}
```

**Actions:**

- `APPROVE` - Move to next step
- `REJECT` - Send back to user with comments
- `REQUEST_INFO` - Ask for clarification

---

#### 20. `PATCH /onboarding/employee/application/update/:applicationID`

**Use Case:** Update specific application fields  
**Business Logic:**

- Correct typos in user data
- Update wrong information
- Fix system errors
- Requires approval for sensitive fields

**Request:**

```json
{
  "updates": {
    "fatherName": "CORRECTED FATHER NAME",
    "dateOfBirth": "1990-01-01"
  },
  "reason": "User provided wrong DOB initially"
}
```

---

#### 21. `GET /onboarding/employee/application/search`

**Use Case:** Search applications for review  
**Business Logic:**

- Search by name, PAN, phone, email
- Filter by status (pending, verified, rejected)
- Filter by assigned employee
- Sort by created date, updated date
- Pagination support

**Query Params:**

```
?query=john&status=verification_pending&assignedTo=EMP_123&page=1&limit=20
```

**Response:**

```json
{
  "applications": [
    {
      "id": "APP_123",
      "name": "JOHN DOE",
      "phone": "9876543210",
      "currentStep": "verification_pending",
      "assignedTo": "Jane Smith",
      "updatedAt": "2026-04-13T10:00:00Z"
    }
  ],
  "total": 145,
  "page": 1,
  "pages": 8
}
```

---

#### 22. `GET /onboarding/employee/application/:applicationID/text`

**Use Case:** View application data as text  
**Business Logic:**

- Display all form fields
- Show verification status per field
- Display KRA/CKYC data
- Show audit trail (who updated what)

**Response:**

```json
{
  "personalDetails": {
    "name": "JOHN DOE",
    "pan": "ABCDE1234F",
    "dob": "1990-01-01",
    "fatherName": "JOHN DOE SR"
  },
  "verificationStatus": {
    "panVerified": true,
    "emailVerified": true,
    "bankVerified": true
  },
  "auditTrail": [
    {
      "action": "PAN_VERIFIED",
      "by": "SYSTEM",
      "at": "2026-04-13T09:00:00Z"
    }
  ]
}
```

---

#### 23. `GET /onboarding/employee/application/:applicationID/document/:name`

**Use Case:** Download/view uploaded documents  
**Business Logic:**

- View PAN card image
- View Aadhaar front/back
- View signature
- View income proof documents
- Download e-signed PDFs

**URL:** `/application/APP_123/document/pan_card`

**Response:** Binary file stream (image/PDF)

---

#### 24. `GET /onboarding/employee/rpd-details/:applicationID/:rpdID`

**Use Case:** View RPD transaction details  
**Business Logic:**

- Show UPI transaction details
- Display bank account info from RPD
- Show name match score
- View QR code generated
- Check transaction timestamp

**Response:**

```json
{
  "rpdId": "RPD_789",
  "status": "SUCCESS",
  "upiLink": "upi://pay?...",
  "qrCode": "data:image/png;base64,...",
  "bankDetails": {
    "accountNumber": "1234567890",
    "accountHolderName": "JOHN DOE",
    "nameMatchScore": 0.92
  },
  "transactionDate": "2026-04-13T10:45:00Z"
}
```

---

#### 25. `POST /onboarding/employee/process-exchange-approvals/:exchange`

**Use Case:** Bulk approve applications for stock exchange  
**Business Logic:**

- Generate CSV files for NSE/BSE/MCX
- Applications must be verified and e-signed
- Submit to depository (NSDL/CDSL)
- Generate UCC codes
- Update application status to "user_setup"

**URL:** `/process-exchange-approvals/NSE`

**Request:**

```json
{
  "applicationIds": ["APP_123", "APP_456", "APP_789"],
  "exchange": "NSE",
  "segments": ["CM", "FO"]
}
```

**Processing:**

1. Validate all applications are e-signed
2. Generate depository registration files
3. Assign UCC codes
4. Submit to exchange
5. Update statuses

---

#### 26. `POST /onboarding/employee/resend-welcome-email`

**Use Case:** Resend welcome email with credentials  
**Business Logic:**

- User didn't receive welcome email
- Email contains login credentials, UCC
- Trading platform access details
- Can resend after account setup complete

**Request:**

```json
{
  "applicationId": "APP_123",
  "email": "john.doe@example.com"
}
```

---

#### 27. `PATCH /onboarding/employee/back-step/:applicationID`

**Use Case:** Move application back one step  
**Business Logic:**

- User made error, employee resets step
- Can go back to any previous step
- Requires employee authorization
- Logs reason for audit

**Request:**

```json
{
  "targetStep": "bank_details",
  "reason": "Wrong account number entered, needs correction"
}
```

---

#### 28. `PATCH /onboarding/employee/update-e-sign-attempt/:applicationID`

**Use Case:** Reset e-sign attempt counter  
**Business Logic:**

- E-sign failed due to technical issue
- Max 3 attempts allowed normally
- Employee can reset counter
- Requires justification

**Request:**

```json
{
  "resetAttempts": true,
  "reason": "Digio service was down, genuine technical issue"
}
```

---

#### 29. `PATCH /onboarding/employee/update-bank-verification-attempt/:applicationID`

**Use Case:** Reset bank verification attempts  
**Business Logic:**

- Max 5 attempts normally
- User entered wrong details multiple times
- Employee verifies and resets
- Requires approval

---

#### 30. `PATCH /onboarding/employee/fetch-kra/:applicationID`

**Use Case:** Manually trigger KRA data fetch  
**Business Logic:**

- KRA fetch failed during flow
- Employee manually triggers re-fetch
- Updates KRA data in application
- Checks for data mismatches

---

#### 31. `GET /onboarding/employee/applications/account-status`

**Use Case:** Check NSE/BSE account creation status  
**Business Logic:**

- Query applications submitted to exchange
- Check if UCC codes generated
- Verify depository registration complete
- Show pending/failed registrations

**Response:**

```json
{
  "pending": 12,
  "completed": 145,
  "failed": 3,
  "applications": [
    {
      "id": "APP_123",
      "ucc": "UCC1234567",
      "exchange": "NSE",
      "status": "ACTIVE",
      "activatedAt": "2026-04-13T12:00:00Z"
    }
  ]
}
```

---

#### 32. `PATCH /onboarding/employee/update-assignee/:applicationID`

**Use Case:** Reassign application to different employee  
**Business Logic:**

- Load balancing
- Employee on leave
- Specialized review needed
- Updates assignedTo field

**Request:**

```json
{
  "newAssignee": "EMP_456",
  "reason": "Original assignee on leave"
}
```

---

#### 33. `PATCH /onboarding/employee/update-bank-dp-details/:applicationID`

**Use Case:** Update bank/DP details manually  
**Business Logic:**

- Fix incorrect bank account info
- Update depository participant ID
- Correct MICR/IFSC codes
- Requires dual approval

---

#### 34. `PATCH /onboarding/employee/update-bank-dp-addition/:modificationID`

**Use Case:** Approve bank addition modification  
**Business Logic:**

- User requested additional bank account
- Employee verifies new bank proof
- Approves/rejects modification
- Updates account list

---

#### 35. `GET /onboarding/employee/fetch-applications`

**Use Case:** Fetch applications between dates for reporting  
**Business Logic:**

- Generate reports
- Export data for analysis
- Filter by date range, status
- Download as CSV/Excel

**Query:**

```
?startDate=2026-04-01&endDate=2026-04-13&status=completed
```

---

### Back Office Operations (6)

#### 36. `POST /onboarding/employee/account-closure`

**Use Case:** Close user account  
**Business Logic:**

- User requests account closure
- Employee verifies request
- Checks for open positions
- Processes closure
- Updates status to closed

**Request:**

```json
{
  "applicationId": "APP_123",
  "ucc": "UCC1234567",
  "reason": "User requested closure",
  "closureDate": "2026-04-20"
}
```

---

#### 37. `POST /onboarding/employee/generate-dp-files`

**Use Case:** Generate depository registration files  
**Business Logic:**

- Bulk generate NSDL/CDSL files
- Format: Fixed-width text files
- Contains user KYC data
- Upload to depository FTP
- Mark applications as submitted

**Request:**

```json
{
  "depository": "NSDL",
  "applicationIds": ["APP_123", "APP_456"],
  "fileType": "NEW_REGISTRATION"
}
```

---

#### 38. `POST /onboarding/employee/insert-pregenerated-client-ids`

**Use Case:** Upload pre-generated UCC codes  
**Business Logic:**

- Exchange provides UCC code range
- Bulk upload to database
- Assign to new applications
- Track usage

**Request (CSV Upload):**

```
UCC1234567,AVAILABLE
UCC1234568,AVAILABLE
UCC1234569,AVAILABLE
```

---

#### 39. `POST /onboarding/employee/insert-e-stamps`

**Use Case:** Upload e-stamp paper inventory  
**Business Logic:**

- E-stamp papers required for agreements
- Upload stamp IDs to system
- Assign to applications during e-sign
- Track stamp usage

**Request:**

```json
{
  "stamps": [
    {
      "stampId": "STAMP_123",
      "value": 100,
      "purchaseDate": "2026-04-01",
      "status": "AVAILABLE"
    }
  ]
}
```

---

### Modification Management (4)

#### 40. `POST /onboarding/employee/modifications`

**Use Case:** Search modification requests  
**Business Logic:**

- Filter by type (bank_modification, segment_addition)
- Filter by status (pending, approved, rejected)
- Assigned to specific employee
- Pagination

**Response:**

```json
{
  "modifications": [
    {
      "id": "MOD_123",
      "userId": "APP_123",
      "type": "BANK_MODIFICATION",
      "status": "PENDING",
      "description": "Change bank account",
      "createdAt": "2026-04-13T10:00:00Z"
    }
  ]
}
```

---

#### 41. `GET /onboarding/employee/modifications/:id`

**Use Case:** View modification details  
**Business Logic:**

- Show current vs proposed changes
- Display supporting documents
- Show user's reason for change
- View modification history

**Response:**

```json
{
  "id": "MOD_123",
  "type": "BANK_MODIFICATION",
  "currentData": {
    "accountNumber": "1234567890",
    "ifsc": "SBIN0001234"
  },
  "proposedData": {
    "accountNumber": "9876543210",
    "ifsc": "HDFC0001234"
  },
  "documents": ["bank_statement.pdf"],
  "reason": "Closed old account, opened new"
}
```

---

#### 42. `POST /onboarding/employee/modifications/:id`

**Use Case:** Approve/reject modification  
**Business Logic:**

- Review documents
- Verify new data
- Approve or reject with reason
- Update application if approved

**Request:**

```json
{
  "action": "APPROVE",
  "comments": "Documents verified, new bank account confirmed"
}
```

---

#### 43. `GET /onboarding/employee/modifications/document/:id`

**Use Case:** Download modification document  
**Business Logic:**

- View supporting documents
- Bank statement for bank modification
- Income proof for segment addition
- Returns binary file

---

## Re-KYC APIs (2)

#### 44. `POST /onboarding/rekyc/income-declaration`

**Use Case:** Annual income re-declaration  
**Business Logic:**

- Regulatory requirement (SEBI)
- User declares current income annually
- Can update income bracket
- Upload new income proof if changed

**Request:**

```json
{
  "currentIncome": "10-25 Lakhs",
  "incomeChanged": true,
  "documentType": "IT_RETURN",
  "documentUrl": "s3://bucket/income-proof.pdf"
}
```

---

#### 45. `POST /onboarding/rekyc/income-no-change`

**Use Case:** Consent that income hasn't changed  
**Business Logic:**

- User declares no change in income
- Simple consent form
- Record timestamp and IP
- No document upload needed

**Request:**

```json
{
  "noChangeConsent": true,
  "currentIncome": "10-25 Lakhs"
}
```

---

## Analytics & Admin (5)

#### 46. `GET /onboarding/analytics/application-summary`

**Use Case:** Dashboard analytics  
**Business Logic:**

- Total applications by status
- Applications per day/week/month
- Conversion funnel metrics
- Average time per step
- Employee performance metrics

**Response:**

```json
{
  "total": 1000,
  "verified": 450,
  "pending": 350,
  "rejected": 200,
  "conversionRate": 0.45,
  "avgCompletionTime": "2.5 days",
  "byStep": {
    "mobile_verification": 1000,
    "pan_verification": 850,
    "e_sign_completed": 450
  }
}
```

---

#### 47. `POST /onboarding/admin/create-employee`

**Use Case:** Create new employee account  
**Business Logic:**

- Admin creates employee
- Assign roles (EMPLOYEE, ANALYTICS, ADMIN)
- Set designation (KYC_OFFICER, GROWTH, etc.)
- Send welcome email with credentials

**Request:**

```json
{
  "name": "Jane Smith",
  "phone": "9876543210",
  "email": "jane@company.com",
  "roles": ["EMPLOYEE"],
  "designation": "KYC_OFFICER"
}
```

---

#### 48. `PATCH /onboarding/admin/update-employee/:id`

**Use Case:** Update employee details  
**Business Logic:**

- Change roles
- Update designation
- Activate/deactivate account
- Update contact info

---

#### 49. `PATCH /onboarding/admin/update-employee-signature/:id`

**Use Case:** Upload employee signature  
**Business Logic:**

- Required for document signing
- Used in KYC forms
- Base64 encoded image
- Displayed on printed documents

**Request:**

```json
{
  "signature": "data:image/png;base64,iVBORw0KGgo..."
}
```

---

#### 50. `DELETE /onboarding/admin/delete-employee/:id`

**Use Case:** Deactivate employee  
**Business Logic:**

- Soft delete (not permanent)
- Reassign their applications
- Revoke access
- Maintain audit trail

---

## Internal APIs (1)

#### 51. `GET /onboarding/internal/user-kyc-status`

**Use Case:** Internal service KYC status check  
**Business Logic:**

- Called by other microservices
- Check if user KYC complete
- Verify trading permissions
- Return segment permissions

**Query:** `/internal/user-kyc-status?pan=ABCDE1234F`

**Response:**

```json
{
  "kycComplete": true,
  "status": "VERIFIED",
  "segments": ["NSE_CM", "NSE_FO", "BSE_CM"],
  "ucc": "UCC1234567",
  "dpId": "DP12345678",
  "canTrade": true
}
```

---

## Priority Implementation Order

### Phase 1 (Critical - Week 1)

1. Webhook APIs (2) - **BLOCKING** for production
2. Utility APIs (4) - Better UX
3. Resend email OTP (1)
4. Logout (1)
5. Income proof status (1)

### Phase 2 (Employee Portal - Week 2-3)

1. Employee auth (3)
2. Application search & view (3)
3. Application update/approve (2)
4. Basic modification flow (4)

### Phase 3 (Advanced Features - Week 4+)

1. Back office operations (6)
2. Re-KYC (2)
3. Analytics (1)
4. Admin (4)
5. Internal APIs (1)

---

## Impact Assessment

**Without Webhooks:** ❌ Income proof & RPD won't work  
**Without Employee Portal:** ⚠️ Manual review impossible  
**Without Utilities:** ⚠️ Poor UX, more errors  
**Without Re-KYC:** ⚠️ Regulatory non-compliance  
**Without Analytics:** ⚠️ No business insights
