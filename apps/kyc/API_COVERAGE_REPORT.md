# API Implementation Comparison: Go Onboarding vs TypeScript KYC

## Summary

**Total Go Routes:** ~76 endpoints  
**Implemented in TypeScript:** ~25 endpoints  
**Coverage:** ~33% (Core user flow only)

---

## ✅ IMPLEMENTED (25 endpoints)

### Authentication & User Flow

- ✅ `POST /login`
- ✅ `POST /resend-mobile-otp`
- ✅ `POST /verify/mobile-otp`
- ✅ `POST /user/add-email`
- ✅ `POST /user/verify-email`

### KYC Flow

- ✅ `POST /onboarding/user/pan-number`
- ✅ `POST /onboarding/user/confirm-pan`
- ✅ `POST /onboarding/user/pan-proof-upload`
- ✅ `POST /onboarding/user/aadhaar-card`
- ✅ `POST /onboarding/user/personal-details`
- ✅ `POST /onboarding/user/declaration`
- ✅ `POST /onboarding/user/add-signature`
- ✅ `POST /onboarding/user/add-bank-account`
- ✅ `POST /onboarding/user/rpd-verification`
- ✅ `GET /onboarding/user/rpd-verification`
- ✅ `POST /onboarding/user/initiate-workflow/:workflow`
- ✅ `POST /onboarding/user/verify-workflow/:workflow`
- ✅ `POST /onboarding/user/add-nominee`
- ✅ `POST /onboarding/user/skip-nominee`
- ✅ `POST /onboarding/user/income-proof`
- ✅ `POST /onboarding/user/e-sign-documents`
- ✅ `POST /onboarding/user/initiate-verification`
- ✅ `GET /onboarding/user/application/:applicationId`
- ✅ `GET /onboarding/user`
- ✅ `GET /health` (as `/ping` equivalent)

---

## ❌ MISSING (51 endpoints)

### User Routes (10)

- ❌ `POST /onboarding/user/resend-email-otp`
- ❌ `GET /onboarding/user/income-proof/:consentId` (Account Aggregator status)
- ❌ `POST /onboarding/user/modification/details`
- ❌ `POST /onboarding/user/modification/document`
- ❌ `POST /onboarding/user/set-previous` (Enable previous step)
- ❌ `POST /onboarding/logout`
- ❌ `POST /onboarding/user/set-step` (Dev only)

### Utility Routes (4)

- ❌ `GET /onboarding/utils/bank`
- ❌ `GET /onboarding/utils/bank/details/:code`
- ❌ `POST /onboarding/utils/verify-ifsc`
- ❌ `GET /onboarding/utils/pincode/:pincode`

### Webhook Routes (2)

- ❌ `POST /onboarding/setu-callback` (Setu income proof callback)
- ❌ `POST /onboarding/setu-rpd-callback` (Setu RPD callback)

### Internal Routes (1)

- ❌ `GET /onboarding/internal/user-kyc-status`

### Re-KYC Routes (2)

- ❌ `POST /onboarding/rekyc/income-declaration`
- ❌ `POST /onboarding/rekyc/income-no-change`

### Employee Routes (30)

- ❌ `POST /onboarding/employee/login`
- ❌ `POST /onboarding/employee/resend-otp`
- ❌ `POST /onboarding/employee/verify/mobile-otp`
- ❌ `POST /onboarding/employee/logout`
- ❌ `GET /onboarding/employee/details`
- ❌ `POST /onboarding/employee/application/update/:applicationID`
- ❌ `PATCH /onboarding/employee/application/update/:applicationID`
- ❌ `GET /onboarding/employee/application/search`
- ❌ `GET /onboarding/employee/application/:applicationID/text`
- ❌ `GET /onboarding/employee/application/:applicationID/document/:name`
- ❌ `GET /onboarding/employee/rpd-details/:applicationID/:rpdID`
- ❌ `POST /onboarding/employee/process-exchange-approvals/:exchange`
- ❌ `POST /onboarding/employee/resend-welcome-email`
- ❌ `PATCH /onboarding/employee/back-step/:applicationID`
- ❌ `PATCH /onboarding/employee/update-e-sign-attempt/:applicationID`
- ❌ `PATCH /onboarding/employee/update-bank-verification-attempt/:applicationID`
- ❌ `PATCH /onboarding/employee/fetch-kra/:applicationID`
- ❌ `GET /onboarding/employee/applications/account-status`
- ❌ `PATCH /onboarding/employee/update-assignee/:applicationID`
- ❌ `PATCH /onboarding/employee/update-bank-dp-details/:applicationID`
- ❌ `PATCH /onboarding/employee/update-bank-dp-addition/:modificationID`
- ❌ `GET /onboarding/employee/fetch-applications`
- ❌ `POST /onboarding/employee/account-closure`
- ❌ `POST /onboarding/employee/generate-dp-files`
- ❌ `POST /onboarding/employee/insert-pregenerated-client-ids`
- ❌ `POST /onboarding/employee/insert-e-stamps`
- ❌ `POST /onboarding/employee/modifications`
- ❌ `GET /onboarding/employee/modifications/:id`
- ❌ `POST /onboarding/employee/modifications/:id`
- ❌ `GET /onboarding/employee/modifications/document/:id`

### Analytics Routes (1)

- ❌ `GET /onboarding/analytics/application-summary`

### Admin Routes (4)

- ❌ `POST /onboarding/admin/create-employee`
- ❌ `PATCH /onboarding/admin/update-employee/:id`
- ❌ `PATCH /onboarding/admin/update-employee-signature/:id`
- ❌ `DELETE /onboarding/admin/delete-employee/:id`

---

## Priority Recommendations

### **High Priority** (Core User Experience)

1. `POST /onboarding/user/resend-email-otp` - Required for user flow
2. `POST /onboarding/logout` - Security best practice
3. `POST /onboarding/setu-callback` - Required for Account Aggregator
4. `POST /onboarding/setu-rpd-callback` - Required for RPD verification
5. `GET /onboarding/user/income-proof/:consentId` - Track AA consent status
6. `GET /onboarding/utils/pincode/:pincode` - Address validation
7. `POST /onboarding/utils/verify-ifsc` - Bank validation

### **Medium Priority** (Employee Operations)

1. `POST /onboarding/employee/login` - Employee authentication
2. `GET /onboarding/employee/application/search` - Employee dashboard
3. `POST /onboarding/employee/application/update/:applicationID` - Manual review
4. `PATCH /onboarding/employee/back-step/:applicationID` - Error correction
5. `PATCH /onboarding/employee/update-assignee/:applicationID` - Workload management

### **Low Priority** (Admin & Analytics)

1. `GET /onboarding/analytics/application-summary` - Business intelligence
2. `POST /onboarding/admin/create-employee` - User management
3. All other admin routes
4. Re-KYC routes (can be Phase 2)

---

## Current Implementation Status

### What's Complete

✅ **Core User Onboarding Flow (20 steps)** - Users can complete end-to-end KYC  
✅ **Mock third-party clients** - Digio, Setu, KRA, Protean, etc.  
✅ **Step validation** - Proper flow control  
✅ **Business rules** - Age checks, verification limits, etc.

### What's Missing

❌ **Employee/Admin portal** - No backend support for operations team  
❌ **Webhooks** - No async callback handlers  
❌ **Utility APIs** - Bank/pincode lookups missing  
❌ **Re-KYC flow** - Periodic re-verification not implemented  
❌ **Modifications** - No document update flow  
❌ **Analytics** - No reporting APIs

---

## Recommendation

The current implementation covers the **essential user-facing KYC flow** but is **not production-ready** without:

1. **Webhook handlers** (critical for production)
2. **Employee operations** (needed for manual reviews)
3. **Utility APIs** (better UX)
4. **Error recovery** (set-previous, modifications)

**Action Items:**

- Implement missing high-priority APIs
- Add webhook handlers with proper security
- Create employee authentication & authorization
- Add utility endpoints for better UX
