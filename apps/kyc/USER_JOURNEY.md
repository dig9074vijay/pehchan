# Complete User Journey - KYC Onboarding Flow

## Overview

This document describes the exact end-to-end user journey for completing KYC onboarding, from mobile verification to account activation.

---

## Journey Flow Diagram

```
[START] → Mobile → Email → PAN → Aadhaar → Personal → Bank → Liveness →
Declaration → Nominee → Segments → Income Proof → E-Sign → Verification → [COMPLETE]
```

---

## Detailed Step-by-Step Journey

### Step 1: Mobile Verification

**Endpoint:** `POST /kyc/login`

**User Action:**

1. User opens the app/website
2. Enters mobile number
3. Clicks "Send OTP"

**API Request:**

```json
{
  "mobile": "9876543210"
}
```

**System Action:**

1. Check if user exists
2. Generate 6-digit OTP
3. Send OTP via SMS
4. Store OTP in Redis (5 min expiry)

**User Action:** 5. User receives SMS with OTP 6. Enters OTP in the app 7. Clicks "Verify"

**API Request:** `POST /kyc/verify/mobile-otp`

```json
{
  "mobile": "9876543210",
  "otp": "123456"
}
```

**System Action:** 8. Validate OTP 9. Create/fetch application ID 10. Generate JWT token 11. Return token to user

**Response:**

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGc...",
    "applicationId": "APP_123",
    "currentStep": "email_verification",
    "nextStep": "pan_verification"
  }
}
```

**User sees:** "Login successful! Let's complete your KYC."

---

### Step 2: Email Verification

**Endpoint:** `POST /kyc/add-email`

**User Action:**

1. User enters email address
2. Clicks "Send OTP"

**API Request:**

```json
{
  "email": "john.doe@example.com"
}
```

**System Action:** 3. Validate email format 4. Generate 6-digit OTP 5. Send OTP via email 6. Store OTP in Redis (5 min expiry)

**User Action:** 7. User receives email with OTP 8. Enters OTP 9. Clicks "Verify Email"

**API Request:** `POST /kyc/verify-email`

```json
{
  "otp": "654321"
}
```

**System Action:** 10. Validate OTP 11. Mark email as verified 12. Update application step

**User sees:** "Email verified ✓"

---

### Step 3: PAN Verification

#### 3a. Enter PAN Number

**Endpoint:** `POST /onboarding/user/pan-number`

**User Action:**

1. User enters PAN number
2. User enters date of birth
3. Clicks "Verify"

**API Request:**

```json
{
  "panNumber": "ABCDE1234F",
  "dateOfBirth": "1990-01-01",
  "fullName": "JOHN DOE"
}
```

**System Action:** 4. Validate PAN format (10 chars, 5 alpha, 4 numeric, 1 alpha) 5. Extract category from PAN (P=Person, C=Company, etc.) 6. Check with Protean API for validation 7. Fetch KRA data if available 8. Extract name, DOB from KRA 9. Fuzzy match name with provided name 10. Store PAN details

**User sees:** "PAN verified ✓" or "Please upload PAN card image"

#### 3b. Upload PAN Card Image (if required)

**Endpoint:** `POST /onboarding/user/pan-proof-upload`

**User Action:** 11. User captures/uploads PAN card photo 12. Clicks "Upload"

**API Request:** Multipart form data with PAN card image

**System Action:** 13. Upload image to S3 14. Send to Digio for OCR extraction 15. Extract PAN number, name, DOB from image 16. Match extracted data with entered data 17. If match >= 90%, auto-approve

**User sees:** "PAN card uploaded ✓"

#### 3c. Confirm PAN Details

**Endpoint:** `POST /onboarding/user/confirm-pan`

**User sees:** Screen showing:

- PAN Number: ABCDE1234F
- Full Name: JOHN DOE
- Date of Birth: 01-01-1990
- Category: Individual
- "Confirm" button

**User Action:** 14. Reviews details 15. Clicks "Confirm"

**System Action:** 16. Mark PAN verification complete 17. Update current step to Aadhaar verification

---

### Step 4: Aadhaar Verification

**Endpoint:** `POST /onboarding/user/verify-aadhaar`

**User Action:**

1. User clicks "Verify Aadhaar"

**System Action:** 2. Generate Digio workflow request 3. Redirect to Digio Aadhaar verification page

**User Action:** 4. User enters Aadhaar number on Digio page 5. OTP sent to Aadhaar-linked mobile 6. User enters OTP 7. Aadhaar verified 8. User redirected back to app

**API Request:** `POST /onboarding/user/verify-aadhaar-workflow`

```json
{
  "workflowId": "DIGIO_WF_123"
}
```

**System Action:** 9. Callback from Digio with Aadhaar details 10. Extract: Name, DOB, Address, Gender, Photo 11. Match name with PAN name (fuzzy match >= 70%) 12. Store Aadhaar data 13. Update current step

**User sees:** "Aadhaar verified ✓"

---

### Step 5: Personal Details

**Endpoint:** `POST /onboarding/user/personal-details`

**User sees:** Form pre-filled from PAN/Aadhaar:

- Full Name: JOHN DOE (readonly)
- Date of Birth: 01-01-1990 (readonly)
- Gender: Male
- Father's Name: (empty)
- Mother's Name: (empty)
- Marital Status: (dropdown)
- Spouse Name (if married): (empty)
- Occupation: (dropdown)
- Current Address: (from Aadhaar)
- Permanent Address: (checkbox "Same as current")

**User Action:**

1. User fills missing fields
2. Clicks "Next"

**API Request:**

```json
{
  "fatherName": "JOHN DOE SR",
  "motherName": "JANE DOE",
  "maritalStatus": "Single",
  "occupation": "Salaried",
  "currentAddress": {
    "line1": "123 Main Street",
    "line2": "Andheri West",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400053",
    "country": "India"
  },
  "permanentAddress": null
}
```

**System Action:** 3. Validate all required fields 4. Auto-fill pincode details (city, state) from utility API 5. Store personal details 6. Update current step

**User sees:** "Personal details saved ✓"

---

### Step 6: Bank Account Verification

#### Option A: Penny Drop (Traditional)

**User Action:**

1. User selects "Bank Verification"
2. Enters account number
3. Enters IFSC code
4. Confirms bank name and branch

**System Action:** 5. Validate IFSC from database 6. Show bank name, branch, address 7. User confirms 8. Initiate penny drop (₹1 deposit) 9. User checks bank account 10. Verifies amount deposited

#### Option B: Reverse Penny Drop (Recommended)

**Endpoint:** `POST /onboarding/user/create-rpd`

**User Action:**

1. User selects "Reverse Penny Drop"
2. Clicks "Generate QR Code"

**System Action:** 3. Create RPD request with Setu 4. Generate UPI payment link 5. Generate QR code

**User sees:**

- QR Code to scan
- UPI ID to pay
- Amount: ₹1
- Message: "Pay ₹1 to verify your bank account"

**User Action:** 6. User scans QR with any UPI app 7. Pays ₹1

**Webhook:** `POST /onboarding/setu-rpd-callback`

**System Action:** 8. Receive webhook from Setu 9. Extract bank account number, IFSC, account holder name 10. Fuzzy match name with applicant name (>= 50%) 11. If match successful: - Store bank details - Mark bank verification complete - Send notification: "Bank verified ✓" 12. If name mismatch: - Show error: "Account holder name doesn't match" - Allow retry (max 5 attempts)

**User Action (on success):** 13. User sees "Bank account verified ✓"

---

### Step 7: Liveness Check

**Endpoint:** `POST /onboarding/user/verify-face`

**User Action:**

1. User clicks "Verify Face"
2. Camera opens
3. User takes selfie

**API Request:** Multipart form data with selfieimage

**System Action:** 4. Upload selfie to S3 5. Send to Digio for liveness detection 6. Compare with Aadhaar photo 7. Face match score calculated (0.0 - 1.0) 8. If score >= 0.75: - Mark liveness check complete 9. If score < 0.75: - Ask user to retake photo - Max 3 attempts

**User sees:** "Face verification successful ✓"

---

### Step 8: Upload Signature

**Endpoint:** `POST /onboarding/user/upload-signature`

**User Action:**

1. User draws signature on canvas OR uploads signature image
2. Clicks "Save Signature"

**API Request:** Multipart form data with signature image

**System Action:** 3. Upload signature to S3 4. Store signature URL 5. Mark signature uploaded

**User sees:** "Signature saved ✓"

---

### Step 9: Declaration & Compliance

**Endpoint:** `POST /onboarding/user/declaration`

**User sees:** Form with checkboxes:

- [ ] I am not a politically exposed person (PEP)
- [ ] I am a resident Indian (not NRI)
- [ ] I have not been convicted of any financial crime
- [ ] I agree to receive contract notes via email
- [ ] I have read and agree to terms & conditions

**User Action:**

1. User reads declarations
2. Checks all boxes
3. Clicks "Accept & Continue"

**API Request:**

```json
{
  "politicallyExposed": false,
  "nonResidentialIndian": false,
  "contractNotePreference": "email",
  "termsAccepted": true
}
```

**System Action:** 4. Validate all declarations accepted 5. Store declaration data 6. Record timestamp and IP address

**User sees:** "Declarations recorded ✓"

---

### Step 10: Nominee Details

**User sees:** Screen asking "Do you want to add a nominee?"

- "Add Nominee" button
- "Skip for Now" button

#### Option A: Add Nominee

**Endpoint:** `POST /onboarding/user/add-nominee`

**User sees:** Nominee form:

- Nominee Name
- Relationship (dropdown: Father, Mother, Spouse, Child, Sibling, Other)
- Date of Birth
- Share Percentage (default: 100%)
- "Add More Nominee" button (if total < 100%)

**User Action:**

1. User fills nominee details
2. Clicks "Add Nominee"

**API Request:**

```json
{
  "nominees": [
    {
      "name": "JANE DOE",
      "relationship": "Spouse",
      "dateOfBirth": "1992-05-15",
      "sharePercentage": 100
    }
  ]
}
```

**System Action:** 3. Validate total share percentage = 100% 4. Store nominee details 5. Mark nominee step complete

#### Option B: Skip Nominee

**Endpoint:** `POST /onboarding/user/skip-nominee`

**User Action:**

1. User clicks "Skip for Now"

**System Action:** 2. Mark nominee as skipped 3. Record skip reason

---

### Step 11: Trading Segments Selection

**Endpoint:** `POST /onboarding/user/segments`

**User sees:** Segment selection screen:

- [ ] Equity (Cash) - NSE/BSE
- [ ] Futures & Options (F&O) - NSE/BSE
- [ ] Currency Derivatives - NSE
- [ ] Commodity - MCX

**User Action:**

1. User selects desired segments
2. If F&O selected, additional declarations shown
3. Clicks "Continue"

**API Request:**

```json
{
  "segments": ["NSE_CM", "NSE_FO"],
  "tradingExperience": "Beginner",
  "riskAcknowledgement": true
}
```

**System Action:** 4. Validate segment permissions 5. Store segment preferences

---

### Step 12: Income Proof (Account Aggregator)

**User sees:** "Verify your income to activate F&O trading"

- Explanation of Account Aggregator
- "Link Bank Account" button
- "Skip (Equity only)" button

#### Option A: Link via Account Aggregator

**Endpoint:** `POST /onboarding/user/setup-income-proof`

**User Action:**

1. User clicks "Link Bank Account"

**System Action:** 2. Create consent request with Setu 3. Generate consent redirect URL

**User Action:** 4. User redirected to Account Aggregator app (PhonePe, GooglePay, etc.) 5. User logs in to AA app 6. Selects bank accounts to share 7. Approves consent for 6 months 8. User redirected back to KYC app

**Webhook:** `POST /onboarding/setu-callback` (Consent Approved)

**System Action:** 9. Receive consent approval webhook 10. Create data fetch request with Setu 11. Setu fetches financial data from AA

**Webhook:** `POST /onboarding/setu-callback` (Data Ready)

**System Action:** 12. Receive FI data ready webhook 13. Download transaction data 14. Analyze: - Average balance - Monthly credits - Income pattern 15. Store raw data to S3 (for audit) 16. Mark income proof verified

**User sees:** "Income verified ✓ You can now trade in F&O"

#### Option B: Skip (Equity Only)

**Endpoint:** `POST /onboarding/user/skip-income-proof`

**User Action:**

1. User clicks "Skip"

**System Action:** 2. Mark income proof as skipped 3. Limit segments to Equity only

---

### Step 13: E-Sign Documents

**Endpoint:** `POST /onboarding/user/generate-e-sign`

**System Action (Automatic):**

1. Generate KYC agreement PDF with all collected data
2. Generate depository (DP) agreement PDF
3. Generate FATCA declaration PDF
4. Merge all PDFs
5. Create E-Sign request with Digio
6. Get E-Sign redirect URL

**User sees:** "Your documents are ready for signing"

- List of documents to be signed:
  - ✓ KYC Application Form
  - ✓ Depository Participant Agreement
  - ✓ FATCA Self-Declaration
- "Proceed to E-Sign" button

**User Action:** 6. User clicks "Proceed to E-Sign"

**System Action:** 7. Redirect to Digio E-Sign page

**User Action:** 8. User receives Aadhaar OTP 9. User enters OTP 10. Documents e-signed with digital signature

**Endpoint:** `POST /onboarding/user/verify-e-sign`

**System Action:** 11. Receive E-Sign callback from Digio 12. Download signed PDFs 13. Store to S3 14. Mark E-Sign complete 15. Update step to "Verification Pending"

**User sees:** "Documents signed successfully ✓"

---

### Step 14: Verification by KYC Team

**Status:** User waits for employee verification

**Employee Portal Flow:**

1. **Employee Login:**
   - `POST /onboarding/employee/login`
   - Enter mobile number
   - Receive and verify OTP

2. **Search Applications:**
   - `GET /onboarding/employee/application/search?status=verification_pending`
   - See list of pending applications

3. **Review Application:**
   - `GET /onboarding/employee/application/APP_123/text`
   - View all user-submitted data

4. **View Documents:**
   - `GET /onboarding/employee/application/APP_123/document/pan_card`
   - Download PAN card image
   - Download Aadhaar data
   - Download signed PDFs

5. **Verify Details:**
   - Check name matches across PAN, Aadhaar, Bank
   - Verify face match score >= 75%
   - Verify bank name match score >= 50%
   - Check all declarations accepted
   - Verify E-Sign completed

6. **Approve/Reject:**
   - `POST /onboarding/employee/application/update/APP_123`

   **If Approved:**

   ```json
   {
     "action": "APPROVE",
     "comments": "All documents verified"
   }
   ```

   **If Rejected:**

   ```json
   {
     "action": "REJECT",
     "step": "pan_verification",
     "reason": "PAN card image is blurred",
     "comments": "Please upload a clear PAN card image"
   }
   ```

**If Rejected:**

- User receives notification
- Application sent back to rejected step
- User re-submits documents
- Process repeats

**If Approved:**

- Continue to Step 15

---

### Step 15: Exchange Account Creation

**Endpoint:** `POST /onboarding/employee/process-exchange-approvals/NSE`

**Employee Action:**

1. Employee selects multiple verified applications
2. Clicks "Submit to NSE"

**System Action:** 3. Generate UCC codes for each application 4. Generate depository registration file (NSDL/CDSL) 5. Generate NSE/BSE registration files 6. Submit files to exchange via FTP/API 7. Update application status to "user_setup"

**Exchange Processing (External):** 8. NSE/BSE validates data 9. NSDL/CDSL creates DP account 10. UCC code activated 11. Callback received (usually 24-48 hours)

---

### Step 16: Account Activation

**Endpoint:** `POST /onboarding/employee/resend-welcome-email`

**System Action (Automatic on exchange approval):**

1. Generate welcome email with:
   - UCC Code
   - DP ID
   - Login credentials for trading platform
   - Trading app download links
2. Send email to user
3. Send SMS with credentials
4. Mark application as "Completed"

**User sees (Email):**

```
Congratulations! Your trading account is now active.

Your Details:
- UCC Code: UCC1234567
- DP ID: IN123456
- Client ID: CLIENT123

Login Credentials:
- User ID: JD1234
- Password: XXXXXX (change on first login)

Download Our App:
- Android: [Play Store Link]
- iOS: [App Store Link]

Start Trading Today!
```

---

### Step 17: First Login & Trading

**User Action:**

1. User downloads trading app
2. Logs in with credentials
3. Changes password on first login
4. Adds funds to trading account
5. Starts trading!

---

## Error Handling & User Recovery

### Scenario 1: OTP Not Received

**User Action:**

- Clicks "Resend OTP"

**Endpoints:**

- `POST /onboarding/user/resend-email-otp`
- `POST /kyc/resend-mobile-otp`

**System Action:**

- Rate limit: Max 5 OTPs per 5 minutes
- Generate new OTP
- Send via SMS/Email

---

### Scenario 2: Wants to Change Previous Step Data

**User Action:**

- Clicks "Go Back" button

**Endpoint:** `POST /onboarding/user/set-previous`

**System Action:**

- Check if current step allows going back
- Cannot go back from: E-Sign completed, Verification pending
- Move to previous step
- Allow editing

---

### Scenario 3: Document Rejected by Employee

**User sees:** Notification "Your PAN card was rejected: Image is blurred"

**User Action:**

1. User logs back in
2. System shows current step: PAN Verification
3. User uploads new PAN image
4. Resubmits for verification

**Endpoint:** `POST /onboarding/user/modification/document`

---

### Scenario 4: Want to Modify Bank Details After Approval

**User Action:**

1. User contacts support
2. Requests bank account change

**Employee Action:**

1. `POST /onboarding/employee/modifications`
2. User creates modification request
3. Employee reviews
4. `POST /onboarding/employee/modifications/MOD_123`
5. Approve/Reject

---

### Scenario 5: Session Expired

**User Action:**

- User closes app mid-journey
- Reopens after 3 days

**System Action:**

1. JWT token expired
2. User needs to log in again
3. `POST /kyc/login` → OTP flow
4. After login, system shows current step
5. User continues from where they left off

---

## Timeline Expectations

| Step                     | Expected Duration |
| ------------------------ | ----------------- |
| Mobile Verification      | 1-2 minutes       |
| Email Verification       | 1-2 minutes       |
| PAN Verification         | 2-5 minutes       |
| Aadhaar Verification     | 3-5 minutes       |
| Personal Details         | 3-5 minutes       |
| Bank Verification (RPD)  | 2-3 minutes       |
| Liveness Check           | 1-2 minutes       |
| Upload Signature         | 1 minute          |
| Declaration              | 2 minutes         |
| Nominee Details          | 2-3 minutes       |
| Segments Selection       | 1 minute          |
| Income Proof (AA)        | 5-10 minutes      |
| E-Sign                   | 3-5 minutes       |
| **Total User Time**      | **30-40 minutes** |
| Employee Verification    | 10-15 minutes     |
| Exchange Approval        | 24-48 hours       |
| **Total KYC Completion** | **2-3 days**      |

---

## Mobile App Screen Flow

```
1. [SPLASH] → Login with Mobile
2. [OTP] → Enter OTP → Verify
3. [EMAIL] → Enter Email → Email OTP → Verify
4. [PAN] → Enter PAN & DOB → Upload PAN Card → Confirm
5. [AADHAAR] → Redirect to Digio → Aadhaar OTP → Success
6. [PERSONAL] → Fill Form → Next
7. [BANK] → QR Code → Pay ₹1 → Success
8. [SELFIE] → Take Photo → Verify
9. [SIGNATURE] → Draw/Upload → Save
10. [DECLARATION] → Check All → Accept
11. [NOMINEE] → Add/Skip → Next
12. [SEGMENTS] → Select → Continue
13. [INCOME] → Link Bank → AA Flow → Success
14. [ESIGN] → Review Documents → Sign → Success
15. [PENDING] → "Under Review" Status Screen
16. [APPROVED] → "Congratulations!" → Account Details
17. [TRADING] → Download App → Login → Trade
```

---

## Data Flow Summary

```
User Input (Mobile, Email, PAN, DOB, Aadhaar)
    ↓
3rd Party Verification (Protean PAN, Digio Aadhaar, KRA)
    ↓
User Input (Personal Details, Bank Account)
    ↓
3rd Party Verification (Setu RPD, Digio Liveness)
    ↓
User Input (Signature, Declaration, Nominee, Segments)
    ↓
3rd Party Verification (Setu Account Aggregator)
    ↓
Document Generation (KYC Form, DP Agreement, FATCA)
    ↓
E-Sign (Digio)
    ↓
Employee Manual Verification
    ↓
Exchange Submission (NSE/BSE, NSDL/CDSL)
    ↓
Account Activation
    ↓
User Starts Trading!
```

---

## Key Success Metrics

1. **Completion Rate:** % of users who start vs complete KYC
   - Target: >= 70%

2. **Drop-off Points:** Where users abandon
   - Most common: Income Proof, E-Sign

3. **Average Completion Time:** From start to E-Sign
   - Target: <= 40 minutes

4. **Verification TAT:** Employee verification time
   - Target: <= 24 hours

5. **Rejection Rate:** % of applications rejected
   - Target: <= 15%

6. **End-to-End TAT:** From start to trading
   - Target: <= 3 days

---

## Next Steps After Completion

1. User receives welcome email with credentials
2. Downloads trading app
3. First login (forced password change)
4. Completes app tour
5. Adds funds (UPI/Net Banking/NEFT)
6. Places first trade
7. Becomes active trader!

---

## Re-KYC Journey (Annual)

**Trigger:** Every 12 months from account activation

**Endpoint:** `POST /onboarding/rekyc/income-declaration`

**User Flow:**

1. User receives notification: "Time for annual Re-KYC"
2. User logs in to app
3. System asks: "Has your income changed?"
   - **Yes** → Upload new income proof → Submit
   - **No** → Click "No Change" → Consent recorded
4. Re-KYC completed
5. Trading continues without interruption

---

This is the complete user journey from account creation to first trade!
