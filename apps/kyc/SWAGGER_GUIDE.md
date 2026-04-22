# Swagger API Documentation

## Access Swagger UI

Once the server is running, you can access the interactive API documentation at:

**Swagger UI:** `http://localhost:3000/api-docs`

**Swagger JSON:** `http://localhost:3000/api-docs.json`

## Features

- ✅ Interactive API testing (Try it out!)
- ✅ Complete request/response examples
- ✅ Authentication with JWT Bearer tokens
- ✅ All 25+ API endpoints documented
- ✅ Webhook endpoints documented
- ✅ File upload endpoints (multipart/form-data)

## How to Use

### 1. Start the server

```bash
cd apps/kyc
npm run dev
```

### 2. Open Swagger UI

Navigate to `http://localhost:3000/api-docs` in your browser

### 3. Authenticate (for protected endpoints)

1. Click on the `POST /onboarding/login` endpoint
2. Click "Try it out"
3. Enter a mobile number and execute
4. Use `POST /onboarding/verify/mobile-otp` to verify and get JWT token
5. Copy the JWT token from the response
6. Click the "Authorize" button at the top
7. Paste the token (without "Bearer" prefix)
8. Click "Authorize"

Now you can test all protected endpoints!

### 4. Test Endpoints

- Click on any endpoint to expand it
- Click "Try it out"
- Fill in the required parameters
- Click "Execute"
- See the response below

## API Categories

### Authentication

- Login with mobile
- Verify mobile OTP
- Add email
- Verify email OTP

### PAN Verification

- Verify PAN with DOB
- Upload PAN card image
- Confirm PAN details

### Aadhaar Verification

- Upload Aadhaar front & back images

### User Onboarding

- Submit personal details
- Declaration
- Upload signature
- Add nominees
- Income proof (Account Aggregator)

### Bank Verification

- Penny drop verification
- Reverse Penny Drop (RPD)
- Get RPD status

### Workflows

- Initiate liveness detection
- Verify workflow completion

### E-Sign

- Generate e-sign request
- Verify e-sign completion

### Webhooks

- Setu AA callback
- Setu RPD callback

### Utilities

- Health check
- Bank lookup (future)
- Pincode lookup (future)

## File Upload Endpoints

The following endpoints accept file uploads:

- `POST /onboarding/user/pan-proof-upload` - PAN card image
- `POST /onboarding/user/aadhaar-card` - Aadhaar front & back
- `POST /onboarding/user/add-signature` - Signature image

Use the "Choose File" button in Swagger UI to upload files.

## Response Format

All API responses follow this format:

### Success Response

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    // Response data here
  }
}
```

### Error Response

```json
{
  "success": false,
  "message": "Error message description"
}
```

## JWT Token Format

After successful OTP verification, you'll receive a JWT token:

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "applicationId": "APP_123456",
    "currentStep": "email_verification",
    "nextStep": "pan_verification"
  }
}
```

Use this token in the `Authorization` header for all protected endpoints:

```
Authorization: Bearer <your-token-here>
```

## Testing Workflow

Complete KYC flow testing order:

1. **Login** → `POST /login`
2. **Verify OTP** → `POST /verify/mobile-otp` (get JWT token)
3. **Add Email** → `POST /add-email`
4. **Verify Email** → `POST /verify-email`
5. **PAN Verification** → `POST /user/pan-number`
6. **Aadhaar Upload** → `POST /user/aadhaar-card`
7. **Personal Details** → `POST /user/personal-details`
8. **Bank Verification** → `POST /user/add-bank-account` or RPD
9. **Liveness** → `POST /user/initiate-workflow/selfie`
10. **Declaration** → `POST /user/declaration`
11. **Signature** → `POST /user/add-signature`
12. **Nominee** → `POST /user/add-nominee` or skip
13. **Income Proof** → `POST /user/income-proof` (if F&O)
14. **E-Sign** → `POST /user/e-sign-documents`
15. **Verify E-Sign** → `POST /user/initiate-verification`
16. **Check Status** → `GET /user`

## Production Configuration

For production, update the server URL in `src/config/swagger.ts`:

```typescript
servers: [
  {
    url: 'https://api.yourcompany.com',
    description: 'Production server',
  },
],
```

## Customization

### Update API Info

Edit `src/config/swagger.ts`:

- Change title, description, version
- Add contact information
- Modify server URLs

### Add New Endpoints

Create JSDoc comments in your controllers or add to `src/docs/swagger-routes.ts`:

```typescript
/**
 * @swagger
 * /your-endpoint:
 *   post:
 *     tags:
 *       - Your Tag
 *     summary: Endpoint description
 *     ...
 */
```

## Troubleshooting

### Swagger UI not loading

- Check if server is running on port 3000
- Clear browser cache
- Check console for errors

### 401 Unauthorized

- Make sure you've clicked "Authorize" button
- Verify JWT token is valid and not expired
- Token expires after 7 days

### Cannot test file uploads

- Use Swagger UI's file picker
- Ensure file size is within limits (5MB for images)
- Check Content-Type is multipart/form-data

## Additional Resources

- [Swagger Documentation](https://swagger.io/docs/)
- [OpenAPI Specification](https://swagger.io/specification/)
- [swagger-jsdoc](https://github.com/Surnet/swagger-jsdoc)
- [swagger-ui-express](https://github.com/scottie1984/swagger-ui-express)
