# PAN Verification - Provider Configuration Guide

This document explains how to switch between different PAN verification providers using a unified, config-based approach.

## 🔌 Supported Providers

1. **Decentro** - Primary provider (default)
2. **Protean** - Protean OPV API
3. **Setu** - Setu API

## 🚀 How to Switch Providers

Simply edit the configuration file `/src/config/panVerificationConfig.ts`:

```typescript
import { PanVerificationProvider } from '../enums/PanVerificationEnums';

export const PAN_VERIFICATION_CONFIG = {
  PROVIDER: PanVerificationProvider.DECENTRO, // Change to .PROTEAN or .SETU
  // ...
};
```

**That's it!** The factory automatically routes to the correct provider class.

## 📝 Complete Configuration

All provider configurations are in one place: `src/config/panVerificationConfig.ts`

```typescript
import { PanVerificationProvider } from '../enums/PanVerificationEnums';

export const PAN_VERIFICATION_CONFIG = {
  PROVIDER: PanVerificationProvider.DECENTRO, // Use enum values
  ENABLE_SECONDARY_VERIFICATION: false,

  DECENTRO: {
    API_URL: 'https://in.decentro.tech/v2/kyc',
    CLIENT_ID: 'decentro_client_id',
    CLIENT_SECRET: 'decentro_client_secret',
    MODULE_SECRET: 'decentro_module_secret',
  },

  PROTEAN: {
    API_URL: 'https://api.protean.in',
    API_KEY: 'protean_api_key',
    API_SECRET: 'protean_api_secret',
  },

  SETU: {
    API_URL: 'https://api.setu.co',
    CLIENT_ID: 'setu_client_id',
    CLIENT_SECRET: 'setu_client_secret',
  },
};
```

## 🏗️ Architecture

```
OnboardingService
    ↓
PanVerificationClient (Facade)
    ↓
PanVerificationClientFactory
    ↓
┌───────────────────┬────────────────────┬─────────────────────┐
│  Decentro Client  │  Protean Client    │   Setu Client       │
│  (extends Base)   │  (extends Base)    │   (extends Base)    │
└───────────────────┴────────────────────┴─────────────────────┘
                             ↓
                  BasePanVerificationClient
```

## 📂 File Structure

```
src/
├── config/
│   └── panVerificationConfig.ts        # Single config file for all providers
├── interfaces/
│   └── PanVerificationClient.ts        # Common interface
├── client/
│   ├── BasePanVerificationClient.ts    # Base class with shared logic
│   ├── PanVerificationClient.ts        # Facade (injected into services)
│   ├── PanVerificationClientFactory.ts # Provider selector
│   ├── DecentroPanVerificationClient.ts   # Decentro-specific config
│   ├── ProteanPanVerificationClient.ts    # Protean-specific config
│   └── SetuPanVerificationClient.ts       # Setu-specific config
└── services/
    └── OnboardingService.ts            # Uses PanVerificationClient
```

## 🔄 How It Works

1. **OnboardingService** injects `PanVerificationClient` (facade)
2. **PanVerificationClient** delegates to provider-specific client via factory
3. **Factory** reads `PAN_VERIFICATION_CONFIG.PROVIDER` and returns the correct client
4. Provider-specific clients extend `BasePanVerificationClient` with their own config
5. **BasePanVerificationClient** contains shared implementation logic

## ✅ Benefits

- ✨ **Simple configuration** - change one value to switch providers
- 🔒 **Type-safe** - all providers implement the same interface
- 🧪 **Easy testing** - test providers in isolation or mock the facade
- 📦 **DRY principle** - shared logic in base class, no duplication
- 🎯 **Separation of concerns** - each provider is its own class
- 🚀 **Scalable** - easy to add 10+ providers without bloating one file
- 🔧 **Open/Closed** - add providers without modifying base class

## � Type-Safe Enums

All string literals have been replaced with enums for type safety and consistency:

```typescript
import {
  ConsentType,
  PanVerificationProvider,
  VerificationStatus,
  AadhaarSeedingStatus,
  PanStatus,
  PanVerificationResponseCode,
} from '../enums/PanVerificationEnums';

// Usage examples:
const consent = ConsentType.YES; // Instead of 'Y'
const provider = PanVerificationProvider.DECENTRO; // Instead of 'decentro'
const status = VerificationStatus.SUCCESS; // Instead of 'SUCCESS'
const aadhaarStatus = AadhaarSeedingStatus.YES; // Instead of 'Y'
```

**Benefits:**

- ✅ Compile-time type checking
- ✅ Auto-completion in IDE
- ✅ Prevents typos and incorrect values
- ✅ Easy refactoring across codebase

## �🆕 Adding a New Provider

1. Create new provider client file `src/client/NewProviderPanVerificationClient.ts`:

```typescript
import { Service } from 'typedi';
import { BasePanVerificationClient } from './BasePanVerificationClient';
import { PAN_VERIFICATION_CONFIG } from '../config/panVerificationConfig';

@Service()
export class NewProviderPanVerificationClient extends BasePanVerificationClient {
  protected config = {
    name: 'NewProvider',
    apiUrl: PAN_VERIFICATION_CONFIG.NEW_PROVIDER.API_URL,
    headers: {
      'X-API-KEY': PAN_VERIFICATION_CONFIG.NEW_PROVIDER.API_KEY,
      'Content-Type': 'application/json',
    },
    txnIdPrefix: 'NEWPROV',
    logPrefix: 'NewProviderPanClient',
  };
}
```

2. Add config to `src/config/panVerificationConfig.ts`:

```typescript
NEW_PROVIDER: {
  API_URL: 'https://api.newprovider.com',
  API_KEY: 'api_key',
},
```

3. Add to factory in `PanVerificationClientFactory.ts`:

```typescript
case PanVerificationProvider.NEW_PROVIDER:
  return Container.get(NewProviderPanVerificationClient);
```

Done! Just ~20 lines of code in a new file.

## 🐛 Troubleshooting

**Provider not found error:**

- Check `PROVIDER` value in `panVerificationConfig.ts`
- Ensure it uses enum: `PanVerificationProvider.DECENTRO`, `.PROTEAN`, or `.SETU`
- Verify the provider case exists in `PanVerificationClientFactory.ts`

**API errors:**

- Verify credentials in `panVerificationConfig.ts`
- Check API_URL is correct
- Uncomment actual API call code in `BasePanVerificationClient.ts`
- Override methods in specific provider class if needed

## 📖 Example Usage

```typescript
import { ConsentType } from '../enums/PanVerificationEnums';

// In OnboardingService
const result = await this.panVerificationClient.verifyPAN(
  panNumber,
  applicationId,
  ConsentType.YES, // Type-safe enum instead of 'Y'
  'KYC verification for trading account onboarding'
);

// Check status using enum
if (result.data?.aadhaarSeedingStatus === AadhaarSeedingStatus.YES) {
  // PAN is linked with Aadhaar
}
```

## 🔐 Switching to Production

1. Get API credentials from your provider
2. Add them to `panVerificationConfig.ts` (or load from environment variables)
3. Uncomment the actual API call code in `BasePanVerificationClient.ts`
4. If needed, override methods in specific provider classes for custom logic
5. Test in development environment first
6. Deploy with production configuration

## 💡 Implementation Notes

The base client includes commented-out helper methods for when you need provider-specific logic:

- `buildVerificationPayload()` - Different payload formats per provider
- `getVerificationEndpoint()` - Different API endpoints
- `parseProviderResponse()` - Provider-specific response parsing

Override these methods in specific provider classes if they need custom behavior.

**Example of overriding in a provider class:**

```typescript
@Service()
export class DecentroPanVerificationClient extends BasePanVerificationClient {
  // ... config ...

  protected getVerificationEndpoint(): string {
    return `${this.config.apiUrl}/pan/validation`; // Decentro-specific endpoint
  }
}
```

That's it! Your application now uses a clean, scalable class-based approach for all PAN verification providers.
