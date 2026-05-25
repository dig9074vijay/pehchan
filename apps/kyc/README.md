# KYC Service

Express.js + TypeScript KYC microservice

## Getting Started

### Install dependencies

```bash
# From root directory
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Start production

```bash
npm start
```

## Endpoints

- `GET /health` - Health check
- `GET /api/kyc` - KYC service status

## Environment Variables

Copy `.env.example` to `.env` and configure:

```
PORT=3000
NODE_ENV=development
```
