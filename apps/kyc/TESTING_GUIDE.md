# Complete API Testing Guide - KYC Onboarding

## Table of Contents

1. [Setup & Prerequisites](#setup--prerequisites)
2. [Testing Environment](#testing-environment)
3. [API Testing by Category](#api-testing-by-category)
4. [Test Data](#test-data)
5. [Testing Tools](#testing-tools)
6. [Automated Testing](#automated-testing)
7. [Common Issues & Troubleshooting](#common-issues--troubleshooting)

---

## Setup & Prerequisites

### 1. Install Dependencies

```bash
cd /Users/adityasingh/Desktop/projects/pehchan
npm install
```

### 2. Environment Variables

Create `.env` file in `apps/kyc/`:

```env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=kyc_db
DATABASE_USER=postgres
DATABASE_PASSWORD=password

# JWT
JWT_SECRET=your-secret-key-here
JWT_EXPIRES_IN=7d

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# AWS S3 (Mock for testing)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=mock-key
AWS_SECRET_ACCESS_KEY=mock-secret
AWS_S3_BUCKET=kyc-documents

# Third Party APIs (Mock for testing)
DIGIO_CLIENT_ID=mock-digio-client
DIGIO_CLIENT_SECRET=mock-digio-secret
SETU_CLIENT_ID=mock-setu-client
SETU_CLIENT_SECRET=mock-setu-secret

# Environment
NODE_ENV=development
PORT=3000
```

### 3. Run Database Migrations

```bash
npm run migration:run:kyc
```

### 4. Start the Server

```bash
npm run start:kyc
```

Server should start at: `http://localhost:3000`

---

## Testing Environment

### Base URL

```
Development: http://localhost:3000
Staging: https://staging-api.example.com
Production: https://api.example.com
```

### API Prefix

All endpoints are prefixed with:

- `/kyc` - User authentication
- `/onboarding` - Main KYC flow

---

## API Testing by Category

## 1. Authentication APIs

### 1.1 User Login (Mobile OTP)

**Endpoint:** `POST /kyc/login`

**Test Case 1: Valid Mobile Number**

```bash
curl -X POST http://localhost:3000/kyc/login \
  -H "Content-Type: application/json" \
  -d '{
    "mobile": "9876543210"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "message": "OTP sent to mobile number",
  "data": {
    "otpSent": true,
    "expiresIn": 300
  }
}
```

**Test Case 2: Invalid Mobile Number**

```bash
curl -X POST http://localhost:3000/kyc/login \
  -H "Content-Type: application/json" \
  -d '{
    "mobile": "123"
  }'
```

**Expected Response:** 400 Bad Request

**What to Check:**

- ✅ OTP is logged in console (for testing)
- ✅ OTP stored in Redis with 5 min expiry
- ✅ Response time < 2 seconds

---

### 1.2 Verify Mobile OTP

**Endpoint:** `POST /kyc/verify/mobile-otp`

**Test Case 1: Valid OTP**

```bash
curl -X POST http://localhost:3000/kyc/verify/mobile-otp \
  -H "Content-Type: application/json" \
  -d '{
    "mobile": "9876543210",
    "otp": "123456"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "message": "OTP verified successfully",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "applicationId": "uuid-here",
    "currentStep": "email_verification",
    "nextStep": "pan_verification"
  }
}
```

**Test Case 2: Invalid OTP**

```bash
curl -X POST http://localhost:3000/kyc/verify/mobile-otp \
  -H "Content-Type: application/json" \
  -d '{
    "mobile": "9876543210",
    "otp": "000000"
  }'
```

**Expected Response:** 400 Bad Request

**What to Check:**

- ✅ JWT token generated
- ✅ Token contains `applicationId`
- ✅ Token expires in 7 days
- ✅ Application created in database
- ✅ Invalid OTP returns error

**Save JWT Token:**

```bash
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### 1.3 Resend Mobile OTP

**Endpoint:** `POST /kyc/resend-mobile-otp`

```bash
curl -X POST http://localhost:3000/kyc/resend-mobile-otp \
  -H "Content-Type: application/json" \
  -d '{
    "mobile": "9876543210"
  }'
```

**What to Check:**

- ✅ Rate limited to 5 OTPs per 5 minutes
- ✅ New OTP generated (old one invalidated)

---

## 2. Email Verification APIs

### 2.1 Add Email

**Endpoint:** `POST /kyc/add-email`

```bash
curl -X POST http://localhost:3000/kyc/add-email \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "email": "john.doe@example.com"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "message": "OTP sent to email",
  "data": {
    "email": "john.doe@example.com"
  }
}
```

**What to Check:**

- ✅ Email validation (format check)
- ✅ OTP sent to email (check console logs)
- ✅ OTP stored in Redis

---

### 2.2 Verify Email OTP

**Endpoint:** `POST /kyc/verify-email`

```bash
curl -X POST http://localhost:3000/kyc/verify-email \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "otp": "654321"
  }'
```

**What to Check:**

- ✅ Email marked as verified in database
- ✅ Current step updated to "pan_verification"

---

### 2.3 Resend Email OTP

**Endpoint:** `POST /onboarding/user/resend-email-otp`

```bash
curl -X POST http://localhost:3000/onboarding/user/resend-email-otp \
  -H "Authorization: Bearer $TOKEN"
```

**What to Check:**

- ✅ Rate limiting (max 5 per 5 minutes)
- ✅ New OTP generated

---

## 3. PAN Verification APIs

### 3.1 Verify PAN Number

**Endpoint:** `POST /onboarding/user/pan-number`

```bash
curl -X POST http://localhost:3000/onboarding/user/pan-number \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "panNumber": "ABCDE1234F",
    "dateOfBirth": "1990-01-01",
    "fullName": "JOHN DOE"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "message": "PAN verified successfully",
  "data": {
    "panNumber": "ABCDE1234F",
    "fullName": "JOHN DOE",
    "dateOfBirth": "1990-01-01",
    "category": "Person",
    "kraData": {...}
  }
}
```

**Test Cases:**

1. ✅ Valid PAN format
2. ❌ Invalid PAN format (INVALID123)
3. ❌ Missing DOB
4. ✅ Name fuzzy matching
5. ✅ KRA data fetched

---

### 3.2 Upload PAN Card Image

**Endpoint:** `POST /onboarding/user/pan-proof-upload`

```bash
curl -X POST http://localhost:3000/onboarding/user/pan-proof-upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "pan=@/path/to/pan_card.jpg"
```

**What to Check:**

- ✅ Image uploaded to S3
- ✅ OCR extraction (mocked)
- ✅ PAN number extracted matches entered PAN
- ✅ Name match score >= 0.9

---

### 3.3 Confirm PAN Details

**Endpoint:** `POST /onboarding/user/confirm-pan`

```bash
curl -X POST http://localhost:3000/onboarding/user/confirm-pan \
  -H "Authorization: Bearer $TOKEN"
```

**What to Check:**

- ✅ PAN marked as verified
- ✅ Current step updated to "aadhaar_verification"

---

## 4. Aadhaar Verification APIs

### 4.1 Initiate Aadhaar Workflow

**Endpoint:** `POST /onboarding/user/verify-aadhaar`

```bash
curl -X POST http://localhost:3000/onboarding/user/verify-aadhaar \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "workflowId": "DIGIO_WF_123",
    "redirectUrl": "https://app.digio.in/verify/..."
  }
}
```

---

### 4.2 Verify Aadhaar Workflow

**Endpoint:** `POST /onboarding/user/verify-aadhaar-workflow`

```bash
curl -X POST http://localhost:3000/onboarding/user/verify-aadhaar-workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "workflowId": "DIGIO_WF_123"
  }'
```

**What to Check:**

- ✅ Aadhaar data extracted
- ✅ Name match with PAN >= 0.7
- ✅ Address extracted
- ✅ Gender extracted

---

## 5. Personal Details API

**Endpoint:** `POST /onboarding/user/personal-details`

```bash
curl -X POST http://localhost:3000/onboarding/user/personal-details \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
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
    }
  }'
```

**What to Check:**

- ✅ All required fields validated
- ✅ Pincode validation (exists in database)
- ✅ Auto-fill city, state from pincode
- ✅ Current step updated

---

## 6. Bank Verification APIs

### 6.1 Create RPD Request

**Endpoint:** `POST /onboarding/user/create-rpd`

```bash
curl -X POST http://localhost:3000/onboarding/user/create-rpd \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "rpdId": "RPD_123",
    "upiLink": "upi://pay?pa=merchant@okaxis&pn=KYC&am=1",
    "qrCode": "data:image/png;base64,...",
    "amount": 1,
    "expiresIn": 900
  }
}
```

---

### 6.2 Get RPD Status

**Endpoint:** `GET /onboarding/user/rpd-status/{rpdId}`

```bash
curl -X GET http://localhost:3000/onboarding/user/rpd-status/RPD_123 \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "status": "PENDING",
    "rpdId": "RPD_123"
  }
}
```

---

### 6.3 Webhook: RPD Callback (Manual Test)

**Endpoint:** `POST /onboarding/setu-rpd-callback`

**Simulate Webhook:**

```bash
curl -X POST http://localhost:3000/onboarding/setu-rpd-callback \
  -H "Content-Type: application/json" \
  -d '{
    "rpdId": "RPD_123",
    "status": "SUCCESS",
    "bankDetails": {
      "accountNumber": "1234567890",
      "ifsc": "SBIN0001234",
      "accountHolderName": "JOHN DOE",
      "branch": "MUMBAI FORT",
      "vpa": "john.doe@okaxis"
    },
    "transactionDate": "2026-04-13T10:45:00Z"
  }'
```

**What to Check:**

- ✅ Bank details stored
- ✅ Name fuzzy matching (>= 0.5)
- ✅ Bank verification marked complete
- ✅ Notification sent to user

---

## 7. Other User APIs

### 7.1 Verify Face (Liveness)

**Endpoint:** `POST /onboarding/user/verify-face`

```bash
curl -X POST http://localhost:3000/onboarding/user/verify-face \
  -H "Authorization: Bearer $TOKEN" \
  -F "selfie=@/path/to/selfie.jpg"
```

**What to Check:**

- ✅ Face match score >= 0.75
- ✅ Liveness detection passed
- ✅ Image uploaded to S3

---

### 7.2 Upload Signature

**Endpoint:** `POST /onboarding/user/upload-signature`

```bash
curl -X POST http://localhost:3000/onboarding/user/upload-signature \
  -H "Authorization: Bearer $TOKEN" \
  -F "signature=@/path/to/signature.png"
```

---

### 7.3 Declaration

**Endpoint:** `POST /onboarding/user/declaration`

```bash
curl -X POST http://localhost:3000/onboarding/user/declaration \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "politicallyExposed": false,
    "nonResidentialIndian": false,
    "contractNotePreference": "email",
    "termsAccepted": true
  }'
```

---

### 7.4 Add Nominee

**Endpoint:** `POST /onboarding/user/add-nominee`

```bash
curl -X POST http://localhost:3000/onboarding/user/add-nominee \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "nominees": [
      {
        "name": "JANE DOE",
        "relationship": "Spouse",
        "dateOfBirth": "1992-05-15",
        "sharePercentage": 100
      }
    ]
  }'
```

**What to Check:**

- ✅ Total share percentage = 100%
- ✅ Valid relationship enum
- ✅ Nominee is adult (>= 18 years)

---

### 7.5 Skip Nominee

**Endpoint:** `POST /onboarding/user/skip-nominee`

```bash
curl -X POST http://localhost:3000/onboarding/user/skip-nominee \
  -H "Authorization: Bearer $TOKEN"
```

---

### 7.6 Segments Selection

**Endpoint:** `POST /onboarding/user/segments`

```bash
curl -X POST http://localhost:3000/onboarding/user/segments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "segments": ["NSE_CM", "NSE_FO"],
    "tradingExperience": "Beginner",
    "riskAcknowledgement": true
  }'
```

---

### 7.7 Income Proof (Account Aggregator)

**Endpoint:** `POST /onboarding/user/setup-income-proof`

```bash
curl -X POST http://localhost:3000/onboarding/user/setup-income-proof \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "consentId": "CONSENT_123",
    "redirectUrl": "https://aa.setu.co/..."
  }
}
```

---

### 7.8 Webhook: Setu Callback (Manual Test)

**Endpoint:** `POST /onboarding/setu-callback`

**Test 1: Consent Approved**

```bash
curl -X POST http://localhost:3000/onboarding/setu-callback \
  -H "Content-Type: application/json" \
  -d '{
    "type": "CONSENT_STATUS_UPDATE",
    "consentId": "CONSENT_123",
    "status": "APPROVED",
    "timestamp": "2026-04-13T10:30:00Z"
  }'
```

**Test 2: FI Data Ready**

```bash
curl -X POST http://localhost:3000/onboarding/setu-callback \
  -H "Content-Type: application/json" \
  -d '{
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
  }'
```

**What to Check:**

- ✅ Consent status updated
- ✅ Data fetch triggered
- ✅ FI data stored to S3
- ✅ Income proof marked verified

---

### 7.9 E-Sign

**Endpoint:** `POST /onboarding/user/generate-e-sign`

```bash
curl -X POST http://localhost:3000/onboarding/user/generate-e-sign \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "eSignId": "ESIGN_123",
    "redirectUrl": "https://app.digio.in/esign/..."
  }
}
```

---

## 8. Utility APIs

### 8.1 Search Banks

**Endpoint:** `GET /onboarding/utils/bank?query=HDFC`

```bash
curl -X GET "http://localhost:3000/onboarding/utils/bank?query=HDFC"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "banks": [
      {
        "name": "HDFC BANK",
        "code": "HDFC",
        "branches": 5234
      }
    ]
  }
}
```

---

### 8.2 Get Bank Branches

**Endpoint:** `GET /onboarding/utils/bank/details/HDFC`

```bash
curl -X GET http://localhost:3000/onboarding/utils/bank/details/HDFC
```

---

### 8.3 Verify IFSC

**Endpoint:** `POST /onboarding/utils/verify-ifsc`

```bash
curl -X POST http://localhost:3000/onboarding/utils/verify-ifsc \
  -H "Content-Type: application/json" \
  -d '{
    "ifsc": "SBIN0001234"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "valid": true,
    "bank": "STATE BANK OF INDIA",
    "branch": "MUMBAI FORT",
    "address": "Fort, Mumbai - 400001",
    "micr": "400002001",
    "city": "MUMBAI",
    "state": "MAHARASHTRA"
  }
}
```

---

### 8.4 Get Pincode Details

**Endpoint:** `GET /onboarding/utils/pincode/400001`

```bash
curl -X GET http://localhost:3000/onboarding/utils/pincode/400001
```

---

## 9. Employee Portal APIs

### 9.1 Employee Login

**Endpoint:** `POST /onboarding/employee/login`

```bash
curl -X POST http://localhost:3000/onboarding/employee/login \
  -H "Content-Type: application/json" \
  -d '{
    "mobile": "9876543210"
  }'
```

---

### 9.2 Verify Employee OTP

**Endpoint:** `POST /onboarding/employee/verify/mobile-otp`

```bash
curl -X POST http://localhost:3000/onboarding/employee/verify/mobile-otp \
  -H "Content-Type: application/json" \
  -d '{
    "mobile": "9876543210",
    "otp": "123456"
  }'
```

**Save Employee Token:**

```bash
export EMP_TOKEN="eyJhbGc..."
```

---

### 9.3 Search Applications

**Endpoint:** `GET /onboarding/employee/application/search`

```bash
curl -X GET "http://localhost:3000/onboarding/employee/application/search?status=verification_pending&page=1&limit=20" \
  -H "Authorization: Bearer $EMP_TOKEN"
```

---

### 9.4 Get Application Details

**Endpoint:** `GET /onboarding/employee/application/{applicationId}/text`

```bash
curl -X GET http://localhost:3000/onboarding/employee/application/APP_123/text \
  -H "Authorization: Bearer $EMP_TOKEN"
```

---

### 9.5 Approve/Reject Application

**Endpoint:** `POST /onboarding/employee/application/update/{applicationId}`

**Approve:**

```bash
curl -X POST http://localhost:3000/onboarding/employee/application/update/APP_123 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMP_TOKEN" \
  -d '{
    "action": "APPROVE",
    "comments": "All documents verified"
  }'
```

**Reject:**

```bash
curl -X POST http://localhost:3000/onboarding/employee/application/update/APP_123 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMP_TOKEN" \
  -d '{
    "action": "REJECT",
    "step": "pan_verification",
    "reason": "PAN image is blurred",
    "comments": "Please upload a clear image"
  }'
```

---

## 10. Admin APIs

### 10.1 Create Employee

**Endpoint:** `POST /onboarding/admin/create-employee`

```bash
curl -X POST http://localhost:3000/onboarding/admin/create-employee \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "name": "Jane Smith",
    "phone": "9876543210",
    "email": "jane@company.com",
    "roles": ["EMPLOYEE", "KYC_OFFICER"],
    "designation": "KYC Officer"
  }'
```

---

## 11. Analytics API

**Endpoint:** `GET /onboarding/analytics/application-summary`

```bash
curl -X GET "http://localhost:3000/onboarding/analytics/application-summary?startDate=2026-04-01&endDate=2026-04-13" \
  -H "Authorization: Bearer $EMP_TOKEN"
```

---

## Test Data

### Valid Test PANs

```
ABCDE1234F - Individual
AAACB1234C - Company
ABCDE1234P - Person (Minor)
```

### Valid Test Mobile Numbers

```
9876543210
9876543211
9876543212
```

### Valid Test Emails

```
test1@example.com
test2@example.com
john.doe@gmail.com
```

### Valid Test IFSCs

```
SBIN0001234 - State Bank of India
HDFC0000001 - HDFC Bank
ICIC0001234 - ICICI Bank
```

### Valid Test Pincodes

```
400001 - Mumbai
110001 - Delhi
560001 - Bangalore
```

---

## Testing Tools

### 1. Postman Collection

Create a Postman collection with all endpoints:

1. **Import Environment:**
   - Base URL: `http://localhost:3000`
   - TOKEN: (set after login)
   - EMP_TOKEN: (set after employee login)

2. **Folder Structure:**
   - Authentication
   - User KYC Flow
   - Employee Portal
   - Admin Portal
   - Utilities
   - Webhooks

---

### 2. cURL Scripts

Create `test.sh`:

```bash
#!/bin/bash

BASE_URL="http://localhost:3000"

# Test 1: Login
echo "Testing Login..."
RESPONSE=$(curl -s -X POST $BASE_URL/kyc/login \
  -H "Content-Type: application/json" \
  -d '{"mobile": "9876543210"}')

echo $RESPONSE | jq '.'

# Extract OTP from logs and verify
# ... continue with other tests
```

Run:

```bash
chmod +x test.sh
./test.sh
```

---

### 3. Jest/Supertest (Automated Tests)

Create `tests/api.test.ts`:

```typescript
import request from 'supertest';
import app from '../src/index';

describe('KYC API Tests', () => {
  let token: string;
  let applicationId: string;

  it('should login with mobile number', async () => {
    const response = await request(app).post('/kyc/login').send({ mobile: '9876543210' }).expect(200);

    expect(response.body.success).toBe(true);
  });

  it('should verify OTP', async () => {
    const response = await request(app).post('/kyc/verify/mobile-otp').send({ mobile: '9876543210', otp: '123456' }).expect(200);

    token = response.body.data.token;
    applicationId = response.body.data.applicationId;

    expect(token).toBeDefined();
  });

  // ... more tests
});
```

Run tests:

```bash
npm test
```

---

## Common Issues & Troubleshooting

### Issue 1: JWT Token Expired

**Error:** "Token expired or invalid"
**Solution:** Re-login to get new token

### Issue 2: OTP Not Received

**Solution:** Check console logs for OTP (in development mode)

### Issue 3: Database Connection Failed

**Solution:**

```bash
# Check Postgres is running
brew services list

# Start Postgres
brew services start postgresql@14
```

### Issue 4: Redis Connection Failed

**Solution:**

```bash
# Start Redis
brew services start redis
```

### Issue 5: Webhook Not Triggering

**Solution:** Use ngrok for local testing:

```bash
ngrok http 3000
# Use ngrok URL in webhook configuration
```

---

## Performance Testing

### Load Test with Apache Bench

```bash
# Test login endpoint with 1000 requests, 10 concurrent
ab -n 1000 -c 10 -p login.json -T application/json \
  http://localhost:3000/kyc/login
```

### Test with k6

```javascript
import http from 'k6/http';
import { check } from 'k6';

export default function () {
  const payload = JSON.stringify({
    mobile: '9876543210',
  });

  const response = http.post('http://localhost:3000/kyc/login', payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  check(response, {
    'status is 200': (r) => r.status === 200,
  });
}
```

Run:

```bash
k6 run loadtest.js
```

---

## Security Testing

### 1. Test JWT Validation

```bash
# Try accessing protected endpoint without token
curl -X GET http://localhost:3000/onboarding/user/application/APP_123

# Expected: 401 Unauthorized
```

### 2. Test Rate Limiting

```bash
# Send 10 OTP requests rapidly
for i in {1..10}; do
  curl -X POST http://localhost:3000/kyc/login \
    -H "Content-Type: application/json" \
    -d '{"mobile": "9876543210"}'
done

# Expected: Last 5 requests should fail
```

### 3. Test SQL Injection

```bash
curl -X POST http://localhost:3000/onboarding/user/pan-number \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "panNumber": "ABCDE1234F; DROP TABLE applications;--",
    "dateOfBirth": "1990-01-01"
  }'

# Expected: Validation error, not SQL execution
```

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
name: API Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

      redis:
        image: redis
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v2
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm install

      - name: Run migrations
        run: npm run migration:run:kyc
        env:
          DATABASE_HOST: postgres
          DATABASE_PASSWORD: postgres

      - name: Run tests
        run: npm test
```

---

## Complete Test Checklist

### Phase 1: User Flow (Essential)

- [ ] Login with mobile OTP
- [ ] Verify mobile OTP
- [ ] Add email
- [ ] Verify email OTP
- [ ] PAN verification (number + image)
- [ ] Aadhaar verification
- [ ] Personal details
- [ ] Bank verification (RPD)
- [ ] Liveness check
- [ ] Upload signature
- [ ] Declaration
- [ ] Nominee (add & skip)
- [ ] Segments selection
- [ ] Income proof (AA)
- [ ] E-Sign initiation
- [ ] Get application status

### Phase 2: Webhooks (Critical)

- [ ] Setu RPD callback
- [ ] Setu AA consent callback
- [ ] Setu AA data ready callback

### Phase 3: Employee Portal

- [ ] Employee login
- [ ] Search applications
- [ ] View application details
- [ ] Approve application
- [ ] Reject application
- [ ] View documents

### Phase 4: Utilities

- [ ] Search banks
- [ ] Get bank branches
- [ ] Verify IFSC
- [ ] Get pincode details

### Phase 5: Advanced Features

- [ ] Modification requests
- [ ] Re-KYC flow
- [ ] Analytics dashboard
- [ ] Admin operations

---

## Monitoring & Logging

### Check Application Logs

```bash
tail -f logs/kyc.log
```

### Check Database Records

```sql
-- Check applications
SELECT id, mobile_number, current_step, next_step, created_at
FROM applications
ORDER BY created_at DESC
LIMIT 10;

-- Check verification status
SELECT id, is_pan_verified, is_email_verified,
       is_bank_account_verified, e_signature_completed
FROM applications
WHERE id = 'APP_123';
```

### Check Redis Keys

```bash
redis-cli

# List all OTP keys
KEYS *otp*

# Get specific OTP
GET mobile-otp:9876543210

# Check application cache
GET application:APP_123
```

---

This comprehensive guide should help you test all APIs systematically!
