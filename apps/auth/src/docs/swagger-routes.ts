/**
 * @swagger
 * /auth/health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Health check
 *     description: Check if the auth service is running
 *     responses:
 *       200:
 *         description: Service is healthy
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
 *                   example: "Auth service is healthy"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */

/**
 * @swagger
 * /auth/send-otp:
 *   post:
 *     tags:
 *       - OTP
 *     summary: Send OTP
 *     description: Send a one-time password to the provided mobile number. Also acts as the initial login entry point.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobileNumber
 *               - deviceID
 *               - deviceType
 *               - deviceModel
 *               - osVersion
 *               - appVersion
 *             properties:
 *               mobileNumber:
 *                 type: string
 *                 example: "9876543210"
 *                 description: 10-digit Indian mobile number
 *               deviceID:
 *                 type: string
 *                 example: "device-uuid-1234"
 *               deviceType:
 *                 type: string
 *                 enum: [android, ios]
 *                 example: "android"
 *               deviceModel:
 *                 type: string
 *                 example: "Samsung Galaxy S21"
 *               osVersion:
 *                 type: string
 *                 example: "13.0"
 *               appVersion:
 *                 type: string
 *                 example: "1.2.3"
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
 *                 requestId:
 *                   type: string
 *                   example: "01HXYZ123"
 *       400:
 *         description: Invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: User blocked
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 isBlocked:
 *                   type: boolean
 *                   example: true
 *       425:
 *         description: OTP request too early (resend cooldown active)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Rate limit exceeded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /auth/resend-otp:
 *   post:
 *     tags:
 *       - OTP
 *     summary: Resend OTP
 *     description: Resend OTP for an existing request. Requires device headers and the original requestId.
 *     parameters:
 *       - in: header
 *         name: x-device-id
 *         required: true
 *         schema:
 *           type: string
 *         example: "device-uuid-1234"
 *       - in: header
 *         name: x-device-type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [android, ios]
 *       - in: header
 *         name: x-device-model
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-os-version
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-app-version
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-request-id
 *         required: true
 *         schema:
 *           type: string
 *         description: requestId received from send-otp
 *         example: "01HXYZ123"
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
 *                 example: "01HXYZ123"
 *     responses:
 *       200:
 *         description: OTP resent successfully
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
 *                   example: "OTP resent successfully"
 *                 requestId:
 *                   type: string
 *                   example: "01HXYZ123"
 *                 recipient:
 *                   type: string
 *                   example: "98XXXXX210"
 *       400:
 *         description: Invalid request or request not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Device fingerprint mismatch
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: User blocked
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       422:
 *         description: OTP request expired
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       425:
 *         description: OTP request too early (resend cooldown active)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Rate limit exceeded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /auth/verify-otp:
 *   post:
 *     tags:
 *       - OTP
 *     summary: Verify OTP
 *     description: Verify the OTP and receive auth/refresh/session tokens. Requires device headers.
 *     parameters:
 *       - in: header
 *         name: x-device-id
 *         required: true
 *         schema:
 *           type: string
 *         example: "device-uuid-1234"
 *       - in: header
 *         name: x-device-type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [android, ios]
 *       - in: header
 *         name: x-device-model
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-os-version
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-app-version
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - requestId
 *               - otp
 *             properties:
 *               requestId:
 *                 type: string
 *                 example: "01HXYZ123"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *                 description: 6-digit OTP received via SMS
 *     responses:
 *       200:
 *         description: OTP verified, tokens issued
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TokenResponse'
 *       400:
 *         description: Invalid or expired OTP / request not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Device fingerprint mismatch
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: User blocked
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 isBlocked:
 *                   type: boolean
 *                   example: true
 *       422:
 *         description: OTP request expired
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /auth/refresh-token:
 *   post:
 *     tags:
 *       - Session
 *     summary: Refresh access token
 *     description: Obtain a new access token using a refresh token. Requires device headers and the session token header.
 *     parameters:
 *       - in: header
 *         name: x-session-token
 *         required: true
 *         schema:
 *           type: string
 *         description: Session token received from verify-otp
 *         example: "sess_01HXYZ123"
 *       - in: header
 *         name: x-device-id
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-device-type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [android, ios]
 *       - in: header
 *         name: x-device-model
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-os-version
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-app-version
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *     responses:
 *       200:
 *         description: New access token issued
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TokenResponse'
 *       400:
 *         description: Session token missing
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Invalid or expired refresh token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /auth/verify-token:
 *   get:
 *     tags:
 *       - Session
 *     summary: Verify access token
 *     description: Validate an access token and retrieve session context. Used by other services for auth checks. Requires device headers and Bearer token.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-id
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-device-type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [android, ios]
 *       - in: header
 *         name: x-device-model
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-os-version
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-app-version
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Token is valid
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
 *                   example: "token verified successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: string
 *                       example: "usr_01HXYZ123"
 *                     sessionId:
 *                       type: string
 *                       example: "01HXYZ123"
 *                     deviceType:
 *                       type: string
 *                       example: "android"
 *                     deviceID:
 *                       type: string
 *                       example: "device-uuid-1234"
 *       401:
 *         description: Invalid or expired token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     tags:
 *       - Session
 *     summary: Logout
 *     description: Invalidate the current session. Requires device headers and Bearer token.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-id
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-device-type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [android, ios]
 *       - in: header
 *         name: x-device-model
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-os-version
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-app-version
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Logged out successfully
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
 *                   example: "logged out successfully"
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /auth/create-user:
 *   post:
 *     tags:
 *       - User
 *     summary: Create user (internal)
 *     description: Create a new user account. This is an internal endpoint called by other services.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobileNumber
 *             properties:
 *               mobileNumber:
 *                 type: string
 *                 example: "9876543210"
 *                 description: 10-digit Indian mobile number
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *     responses:
 *       201:
 *         description: User created successfully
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
 *                   example: "User created successfully"
 *                 user:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: string
 *                       example: "usr_01HXYZ123"
 *                     mobileNumber:
 *                       type: string
 *                       example: "9876543210"
 *       400:
 *         description: User already exists or invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       422:
 *         description: Error creating user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
