import { getMetadataArgsStorage } from 'routing-controllers';
import { routingControllersToSpec } from 'routing-controllers-openapi';
import { validationMetadatasToSchemas } from 'class-validator-jsonschema';

const ID_TOKEN_PARAMETER = {
  in: 'header',
  name: 'id-token',
  required: true,
  schema: { type: 'string' },
  description: 'Auth token injected by the API gateway identifying the authenticated user',
};

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'] as const;

function injectIdTokenHeader(spec: any): any {
  if (!spec.paths) return spec;
  for (const path of Object.values(spec.paths) as any[]) {
    for (const method of HTTP_METHODS) {
      if (!path[method]) continue;
      const operation = path[method];
      // Skip endpoints that explicitly opt out of security (public endpoints)
      if (Array.isArray(operation.security) && operation.security.length === 0) continue;
      operation.parameters = [ID_TOKEN_PARAMETER, ...(operation.parameters ?? [])];
    }
  }
  return spec;
}

export function generateSwaggerSpec() {
  const storage = getMetadataArgsStorage();
  const schemas = validationMetadatasToSchemas({
    refPointerPrefix: '#/components/schemas/',
  });

  return injectIdTokenHeader(
    routingControllersToSpec(
      storage,
      {
        routePrefix: '/onboarding',
      },
      {
        openapi: '3.0.0',
        info: {
          title: 'Pehchan KYC API',
          version: '1.0.0',
          description: 'Complete KYC and Onboarding API Documentation',
          contact: {
            name: 'API Support',
            email: 'support@pehchan.com',
          },
        },
        security: [{ IdToken: [] }],
        servers: [
          {
            url: 'http://localhost:4000',
            description: 'Development server',
          },
          {
            url: 'https://fintech-onboarding-api-in-stg.int.zoworld.app',
            description: 'Staging server',
          },
        ],
        components: {
          securitySchemes: {
            IdToken: {
              type: 'apiKey',
              in: 'header',
              name: 'id-token',
              description: 'JWT token injected by the auth middleware identifying the authenticated user',
            },
            BearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
              description: 'Enter JWT token obtained from login/verify-mobile-otp',
            },
          },
          schemas: {
            ...schemas,
            Error: {
              type: 'object',
              properties: {
                success: {
                  type: 'boolean',
                  example: false,
                },
                message: {
                  type: 'string',
                  example: 'Error message',
                },
              },
            },
            Success: {
              type: 'object',
              properties: {
                success: {
                  type: 'boolean',
                  example: true,
                },
                message: {
                  type: 'string',
                  example: 'Operation successful',
                },
                data: {
                  type: 'object',
                },
              },
            },
          },
        },
        tags: [
          {
            name: 'Application',
            description: 'Check user KYC status',
          },
          {
            name: 'Email Verification',
            description: 'Endpoints for email OTP verification',
          },
          {
            name: 'PAN Verification',
            description: 'Endpoints for PAN card verification',
          },
          {
            name: 'CKYC / Aadhaar verification',
            description: 'Endpoints related to CKYC and Aadhaar verification',
          },
          {
            name: 'Bank Verification',
            description: 'Bank account verification via Penny Drop and RPD',
          },
          {
            name: 'Profile Details',
            description: 'Endpoints for updating and managing user profile details',
          },
          {
            name: 'Income Verification',
            description: 'Endpoints for updating and managing user income details',
          },
          {
            name: 'E-Sign',
            description: 'Electronic signature and document signing',
          },
          {
            name: 'Workflows',
            description: 'Liveness detection and document workflows',
          },
          {
            name: 'Webhooks',
            description: 'Webhook callbacks from third-party services',
          },
          {
            name: 'Employee',
            description: 'Employee operations and admin functions',
          },
          {
            name: 'Analytics',
            description: 'Analytics and reporting endpoints',
          },
          {
            name: 'Utilities',
            description: 'Utility endpoints for bank lookup, pincode, etc.',
          },
          {
            name: 'Admin',
            description: 'Administrative functions',
          },
          {
            name: 'Internal',
            description: 'Internal API endpoints',
          },
          {
            name: 'ReKYC',
            description: 'Re-KYC and modification endpoints',
          },
          {
            name: 'Remaining',
            description: 'Endpoints not categorized yet',
          },
        ],
      }
    )
  );
}
