# Account Creation Consumers

## Overview

This module implements the async account creation workflow using SQS consumers, following the pattern from the Go onboarding-service.

## Architecture

```
Employee Approves Application
        ↓
    SQS Queue (DP Registration)
        ↓
DPRegistrationConsumer
    ├─ Fetch Application Data
    ├─ Create CDSL/NSDL DP Account
    ├─ Save DP ID & BO ID
    └─ Send to Backoffice Queue
        ↓
    SQS Queue (Backoffice)
        ↓
BackofficeConsumer
    ├─ Create Client in ERP/Backoffice
    ├─ Generate UCC (Client Code)
    ├─ Convert Lead to Client
    └─ Send to Completion Queue
        ↓
    SQS Queue (Onboarding Complete)
        ↓
OnboardingCompleteConsumer
    ├─ Fetch Signed Documents
    ├─ Encrypt PDFs (PAN as password)
    └─ Email Documents to User
```

## Consumers

### 1. DPRegistrationConsumer

**Purpose:** Creates CDSL/NSDL depository participant accounts for approved KYC applications.

**Workflow:**

1. Receives `applicationId` from SQS queue
2. Fetches application data from database
3. Calls `CDSLClient.createClientDP()` to create demat account
4. Receives DP ID and BO ID (16-digit beneficiary owner ID)
5. Updates application with DP details
6. Sends message to backoffice queue
7. Deletes message from SQS on success

**Queue:** `SQS_DP_REGISTRATION_QUEUE_URL`

### 2. BackofficeConsumer

**Purpose:** Creates trading accounts in backoffice/ERP system.

**Workflow:**

1. Receives `applicationId` from SQS queue
2. Fetches application data from database
3. Generates UCC (Unique Client Code)
4. Calls `BackofficeClient.createClient()` to create trading account
5. Updates lead status to "Converted"
6. Updates application with client code
7. Sends message to onboarding complete queue
8. Deletes message from SQS on success

**Queue:** `SQS_BACKOFFICE_QUEUE_URL`

### 3. OnboardingCompleteConsumer

**Purpose:** Sends encrypted signed documents to users via email.

**Workflow:**

1. Receives `applicationId` from SQS queue
2. Fetches KRA and e-signed documents from S3
3. Encrypts PDFs using user's PAN as password
4. Sends documents via email with templates
5. Deletes message from SQS on success

**Queue:** `SQS_ONBOARDING_COMPLETE_QUEUE_URL`

## Running Consumers

### Start All Consumers

```bash
npm run consumers
```

### Start Individual Consumers

```bash
# DP Registration only
npm run consumers:dp

# Backoffice only
npm run consumers:backoffice

# Onboarding Complete only
npm run consumers:complete
```

### Using ts-node directly

```bash
# All consumers
ts-node src/consumers/index.ts all

# Specific consumer
ts-node src/consumers/index.ts dp
ts-node src/consumers/index.ts backoffice
ts-node src/consumers/index.ts complete
```

## Environment Variables

Required environment variables in `.env`:

```bash
# AWS SQS Configuration
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# SQS Queue URLs
SQS_DP_REGISTRATION_QUEUE_URL=https://sqs.ap-south-1.amazonaws.com/account-id/dp-registration
SQS_BACKOFFICE_QUEUE_URL=https://sqs.ap-south-1.amazonaws.com/account-id/backoffice
SQS_ONBOARDING_COMPLETE_QUEUE_URL=https://sqs.ap-south-1.amazonaws.com/account-id/onboarding-complete

# CDSL/NSDL Configuration
CDSL_API_URL=https://api.cdslindia.com/dp
CDSL_PARTNER_ID=your_partner_id
CDSL_PRIVATE_KEY=path/to/private.key
CDSL_CERTIFICATE=path/to/certificate.pem

# Backoffice/ERP Configuration
BACKOFFICE_API_URL=https://backoffice.example.com/api
BACKOFFICE_API_TOKEN=your_api_token
BACKOFFICE_COMPANY=TIQS

# Storage Buckets
KRA_SIGNED_DOCUMENT_BUCKET=kra-signed-documents
E_SIGNED_DOCUMENT_BUCKET=e-signed-documents

# Email Configuration
EMAIL_SENDER_ID=noreply@example.com

# Application
NODE_ENV=production
```

## Production Deployment

### Using PM2

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: 'kyc-api',
      script: 'dist/index.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
      },
    },
    {
      name: 'dp-consumer',
      script: 'dist/consumers/index.js',
      args: 'dp',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
      },
    },
    {
      name: 'backoffice-consumer',
      script: 'dist/consumers/index.js',
      args: 'backoffice',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
      },
    },
    {
      name: 'onboarding-complete-consumer',
      script: 'dist/consumers/index.js',
      args: 'complete',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
```

Start all services:

```bash
pm2 start ecosystem.config.js
```

### Using Docker

Add to your Dockerfile:

```dockerfile
# Start consumers as separate service
CMD ["node", "dist/consumers/index.js", "all"]
```

Or use docker-compose:

```yaml
version: '3.8'

services:
  kyc-api:
    build: .
    command: node dist/index.js
    ports:
      - '3000:3000'

  dp-consumer:
    build: .
    command: node dist/consumers/index.js dp
    depends_on:
      - kyc-api

  backoffice-consumer:
    build: .
    command: node dist/consumers/index.js backoffice
    depends_on:
      - dp-consumer

  onboarding-complete-consumer:
    build: .
    command: node dist/consumers/index.js complete
    depends_on:
      - backoffice-consumer
```

## Error Handling

### Retry Logic

All consumers implement retry logic:

- **Message deletion:** 3 retries with 1s delay
- **SQS visibility timeout:** Messages auto-retry if processing fails
- **Dead Letter Queue (DLQ):** Configure SQS DLQ for failed messages

### Monitoring

Add monitoring for:

- Queue depth (messages waiting)
- Processing time per message
- Error rates
- DLQ message count

### Logging

All consumers log:

- Message received (applicationId)
- Processing steps
- Success/failure
- Errors with stack traces

Use structured logging in production (Winston, Pino, etc.)

## Development

### Mock Mode

Consumers run with mock responses by default. To enable actual API calls:

1. Add real API credentials to `.env`
2. Uncomment production implementation in:
   - `CDSLClient.ts` - CDSL API calls
   - `BackofficeClient.ts` - ERP API calls
   - `SQSClient.ts` - AWS SQS calls
   - `OnboardingCompleteConsumer.ts` - PDF encryption

### Testing

Test individual components:

```typescript
import { Container } from 'typedi';
import { DPRegistrationConsumer } from './DPRegistrationConsumer';

const consumer = Container.get(DPRegistrationConsumer);
// Test logic...
```

## Troubleshooting

### Consumer not processing messages

1. Check SQS queue URL is correct
2. Verify AWS credentials
3. Check queue visibility timeout (should be > processing time)
4. Look for errors in logs

### DP account creation failing

1. Verify CDSL credentials
2. Check digital signature configuration
3. Validate application data (PAN, bank, address)
4. Review CDSL API logs

### Backoffice client creation failing

1. Verify ERP API URL and token
2. Check lead exists and is not closed
3. Validate UCC generation logic
4. Review ERP API logs

### Email not sent

1. Check notification client configuration
2. Verify document exists in S3
3. Check PDF encryption logic
4. Review email template

## Future Enhancements

- [ ] Add Prometheus metrics
- [ ] Implement circuit breaker pattern
- [ ] Add distributed tracing (OpenTelemetry)
- [ ] Support for multiple DP providers
- [ ] Batch processing for multiple applications
- [ ] Real-time status updates via WebSocket
- [ ] Admin dashboard for consumer monitoring
