/**
 * @swagger
 * /onboarding/login:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Login with mobile number
 *     description: Initiate login by sending OTP to the provided mobile number
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobile
 *             properties:
 *               mobile:
 *                 type: string
 *                 example: "9876543210"
 *                 description: 10-digit Indian mobile number
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "OTP sent successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     requestId:
 *                       type: string
 *                       example: "01HXYZ123"
 *       400:
 *         description: Invalid mobile number
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /onboarding/verify/mobile-otp:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Verify mobile OTP
 *     description: Verify the OTP sent to mobile and get JWT token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - otp
 *             properties:
 *               otp:
 *                 type: string
 *                 example: "123456"
 *                 description: 6-digit OTP received via SMS
 *     responses:
 *       200:
 *         description: OTP verified, JWT token returned
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "OTP verified successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                       example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                     applicationId:
 *                       type: string
 *                       example: "APP_123456"
 *                     currentStep:
 *                       type: string
 *                       example: "email_verification"
 *                     nextStep:
 *                       type: string
 *                       example: "pan_verification"
 *       400:
 *         description: Invalid or expired OTP
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /onboarding/add-email:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Add email address
 *     description: Add email and send OTP for verification
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: Email OTP sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       401:
 *         description: Unauthorized - Invalid or missing JWT token
 */

/**
 * @swagger
 * /onboarding/verify-email:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Verify email OTP
 *     description: Verify the OTP sent to email address
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/pan-number:
 *   post:
 *     tags:
 *       - PAN Verification
 *     summary: Verify PAN with DOB
 *     description: Verify PAN number with date of birth and full name
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - panNumber
 *               - dateOfBirth
 *             properties:
 *               panNumber:
 *                 type: string
 *                 example: "ABCDE1234F"
 *                 description: 10-character PAN number
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *                 example: "1990-01-01"
 *               fullName:
 *                 type: string
 *                 example: "JOHN DOE"
 *     responses:
 *       200:
 *         description: PAN verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "PAN verified successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: "JOHN DOE"
 *                     category:
 *                       type: string
 *                       example: "Individual"
 *                     aadhaarLinked:
 *                       type: boolean
 *                       example: true
 *       400:
 *         description: PAN verification failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /onboarding/user/pan-proof-upload:
 *   post:
 *     tags:
 *       - PAN Verification
 *     summary: Upload PAN card image
 *     description: Upload PAN card image for OCR verification
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - pan
 *             properties:
 *               pan:
 *                 type: string
 *                 format: binary
 *                 description: PAN card image (JPG, PNG, max 5MB)
 *     responses:
 *       200:
 *         description: PAN card verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/aadhaar-card:
 *   post:
 *     tags:
 *       - Aadhaar Verification
 *     summary: Upload Aadhaar card
 *     description: Upload front and back images of Aadhaar card for verification
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - aadhaarFront
 *               - aadhaarBack
 *             properties:
 *               aadhaarFront:
 *                 type: string
 *                 format: binary
 *                 description: Aadhaar front image
 *               aadhaarBack:
 *                 type: string
 *                 format: binary
 *                 description: Aadhaar back image
 *     responses:
 *       200:
 *         description: Aadhaar verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/personal-details:
 *   post:
 *     tags:
 *       - User Onboarding
 *     summary: Submit personal details
 *     description: Submit personal information including gender, occupation, segments
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - gender
 *               - occupation
 *               - segments
 *             properties:
 *               gender:
 *                 type: string
 *                 enum: [Male, Female, Other]
 *                 example: "Male"
 *               occupation:
 *                 type: string
 *                 example: "Private Sector"
 *               segments:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["EQUITY", "COMMODITY"]
 *               annualIncome:
 *                 type: string
 *                 example: "5-10 Lac"
 *               tradingExperience:
 *                 type: string
 *                 example: "Between 1 to 2 years"
 *     responses:
 *       200:
 *         description: Personal details saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/add-bank-account:
 *   post:
 *     tags:
 *       - Bank Verification
 *     summary: Add bank account (Penny Drop)
 *     description: Verify bank account using penny drop method
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - accountNumber
 *               - ifsc
 *               - accountHolderName
 *             properties:
 *               accountNumber:
 *                 type: string
 *                 example: "1234567890"
 *               ifsc:
 *                 type: string
 *                 example: "SBIN0001234"
 *               accountHolderName:
 *                 type: string
 *                 example: "JOHN DOE"
 *     responses:
 *       200:
 *         description: Bank account verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/rpd-verification:
 *   post:
 *     tags:
 *       - Bank Verification
 *     summary: Create Reverse Penny Drop request
 *     description: Initiate reverse penny drop verification
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: RPD request created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     rpdId:
 *                       type: string
 *                     upiLink:
 *                       type: string
 *                     qrCode:
 *                       type: string
 *   get:
 *     tags:
 *       - Bank Verification
 *     summary: Get RPD status
 *     description: Check the status of reverse penny drop verification
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: RPD status retrieved
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/initiate-workflow/{workflow}:
 *   post:
 *     tags:
 *       - Workflows
 *     summary: Initiate workflow (Selfie/SEBI/Aadhaar)
 *     description: Start a verification workflow (liveness detection, digilocker, etc.)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: workflow
 *         required: true
 *         schema:
 *           type: string
 *           enum: [selfie, sebi, aadhaar]
 *         description: Workflow type
 *     responses:
 *       200:
 *         description: Workflow initiated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     requestId:
 *                       type: string
 *                     redirectUrl:
 *                       type: string
 */

/**
 * @swagger
 * /onboarding/user/verify-workflow/{workflow}:
 *   post:
 *     tags:
 *       - Workflows
 *     summary: Verify workflow completion
 *     description: Verify that a workflow has been completed successfully
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: workflow
 *         required: true
 *         schema:
 *           type: string
 *           enum: [selfie, sebi, aadhaar]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - requestId
 *             properties:
 *               requestId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Workflow verified
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/declaration:
 *   post:
 *     tags:
 *       - User Onboarding
 *     summary: Submit declaration
 *     description: Submit PEP status and NRI declaration
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - politicallyExposed
 *               - nri
 *             properties:
 *               politicallyExposed:
 *                 type: boolean
 *                 example: false
 *               nri:
 *                 type: boolean
 *                 example: false
 *               contractNotePreference:
 *                 type: string
 *                 example: "email"
 *               regulatoryActions:
 *                 type: boolean
 *                 example: false
 *               settlementTimeFrame:
 *                 type: string
 *                 example: "T+2"
 *     responses:
 *       200:
 *         description: Declaration submitted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/add-signature:
 *   post:
 *     tags:
 *       - User Onboarding
 *     summary: Upload signature
 *     description: Upload signature image (JPEG only, max 4MB). Advances onboarding step to NOMINEE.
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - signature
 *             properties:
 *               signature:
 *                 type: string
 *                 format: binary
 *                 description: JPEG image file, max 4MB
 *     responses:
 *       200:
 *         description: Signature uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Signature uploaded successfully"
 *                 user:
 *                   $ref: '#/components/schemas/Application'
 *       400:
 *         description: Validation error (missing file, wrong MIME type, file too large, wrong step)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /onboarding/user/add-nominee:
 *   post:
 *     tags:
 *       - User Onboarding
 *     summary: Add nominees
 *     description: Submit all nominees in one request (1–3 nominees). Total sharePercentage across all nominees must equal 100.
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: array
 *             minItems: 1
 *             maxItems: 3
 *             description: "Max nominees is controlled by MAX_NOMINEES in kycHelpers.ts (currently 3)"
 *             items:
 *               type: object
 *               required:
 *                 - title
 *                 - firstName
 *                 - lastName
 *                 - phone
 *                 - email
 *                 - dateOfBirth
 *                 - relation
 *                 - line1
 *                 - pincode
 *                 - city
 *                 - state
 *                 - country
 *                 - sharePercentage
 *                 - documentType
 *                 - documentNumber
 *               properties:
 *                 title:
 *                   type: string
 *                   enum: [Mr, Mrs, Miss, Ms, M/S]
 *                   example: "Mr"
 *                 firstName:
 *                   type: string
 *                   example: "John"
 *                 lastName:
 *                   type: string
 *                   example: "Doe"
 *                 phone:
 *                   type: string
 *                   example: "9876543210"
 *                 email:
 *                   type: string
 *                   format: email
 *                   example: "john.doe@example.com"
 *                 dateOfBirth:
 *                   type: string
 *                   example: "15/06/1990"
 *                   description: "DD/MM/YYYY or DD-MM-YYYY"
 *                 relation:
 *                   type: string
 *                   enum: [Spouse, Son, Daughter, Father, Mother, Brother, Sister, Grand-Son, Grand-Daughter, Grand-Father, Grand-Mother, Not Provided, Others]
 *                   example: "Spouse"
 *                 line1:
 *                   type: string
 *                   example: "123 Main Street"
 *                 line2:
 *                   type: string
 *                   example: "Apt 4B"
 *                 pincode:
 *                   type: string
 *                   example: "400001"
 *                 city:
 *                   type: string
 *                   example: "Mumbai"
 *                 state:
 *                   type: string
 *                   example: "Maharashtra"
 *                 country:
 *                   type: string
 *                   example: "India"
 *                 sharePercentage:
 *                   type: number
 *                   example: 100
 *                   description: "Share percentage — must total 100 across all nominees"
 *                 documentType:
 *                   type: string
 *                   enum: [PAN, Driving License, Passport, Aadhaar]
 *                   example: "PAN"
 *                 documentNumber:
 *                   type: string
 *                   example: "ABCDE1234F"
 *                   description: "For Aadhaar, provide last 4 digits only"
 *                 guardianName:
 *                   type: string
 *                   description: "Required if nominee is a minor"
 *                 guardianPhone:
 *                   type: string
 *                   description: "Required if nominee is a minor"
 *                 guardianEmail:
 *                   type: string
 *                   description: "Required if nominee is a minor"
 *                 guardianAddress:
 *                   type: string
 *                   description: "Required if nominee is a minor"
 *                 guardianCity:
 *                   type: string
 *                   description: "Required if nominee is a minor"
 *                 guardianState:
 *                   type: string
 *                   description: "Required if nominee is a minor"
 *                 guardianPincode:
 *                   type: string
 *                   description: "Required if nominee is a minor"
 *                 guardianRelation:
 *                   type: string
 *                   description: "Relation of guardian to nominee"
 *     responses:
 *       200:
 *         description: Nominees saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Nominee added successfully"
 *                 nominees:
 *                   type: array
 *                   items:
 *                     type: object
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     phone:
 *                       type: string
 *                     currentStep:
 *                       type: string
 *                     nextStep:
 *                       type: string
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /onboarding/user/skip-nominee:
 *   post:
 *     tags:
 *       - User Onboarding
 *     summary: Skip nominee step
 *     description: Skip adding nominees
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Nominee step skipped
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user/income-proof:
 *   post:
 *     tags:
 *       - User Onboarding
 *     summary: Setup income proof (Account Aggregator)
 *     description: Initiate Account Aggregator flow for income verification
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               skipIncomeProof:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: Income proof setup initiated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     consentId:
 *                       type: string
 *                     redirectUrl:
 *                       type: string
 */

/**
 * @swagger
 * /onboarding/user/e-sign-documents:
 *   post:
 *     tags:
 *       - E-Sign
 *     summary: Generate e-sign request
 *     description: Generate e-sign request for KYC documents
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - dateOfBirth
 *               - location
 *             properties:
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *               location:
 *                 type: object
 *                 properties:
 *                   latitude:
 *                     type: number
 *                   longitude:
 *                     type: number
 *                   accuracy:
 *                     type: number
 *     responses:
 *       200:
 *         description: E-sign request generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     eSignId:
 *                       type: string
 *                     redirectUrl:
 *                       type: string
 */

/**
 * @swagger
 * /onboarding/user/initiate-verification:
 *   post:
 *     tags:
 *       - E-Sign
 *     summary: Verify e-sign completion
 *     description: Check if e-sign has been completed
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: E-sign verification status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/user:
 *   get:
 *     tags:
 *       - User Onboarding
 *     summary: Get user application status
 *     description: Retrieve current KYC application status and progress
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Application status retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Application'
 */

/**
 * @swagger
 * /onboarding/setu-callback:
 *   post:
 *     tags:
 *       - Webhooks
 *     summary: Setu Account Aggregator callback
 *     description: Webhook endpoint for Setu AA consent and data callbacks
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [CONSENT_STATUS_UPDATE, FI_DATA_READY]
 *               consentId:
 *                 type: string
 *               sessionId:
 *                 type: string
 *               status:
 *                 type: string
 *     responses:
 *       200:
 *         description: Callback processed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/setu-rpd-callback:
 *   post:
 *     tags:
 *       - Webhooks
 *     summary: Setu RPD callback
 *     description: Webhook endpoint for Reverse Penny Drop verification
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rpdId:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [SUCCESS, FAILURE]
 *               bankDetails:
 *                 type: object
 *     responses:
 *       200:
 *         description: RPD callback processed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 */

/**
 * @swagger
 * /onboarding/ping:
 *   get:
 *     tags:
 *       - Utilities
 *     summary: Health check
 *     description: Check if the API is running
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
