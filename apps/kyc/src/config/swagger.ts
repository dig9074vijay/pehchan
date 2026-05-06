import { getMetadataArgsStorage } from 'routing-controllers';
import { routingControllersToSpec } from 'routing-controllers-openapi';
import { validationMetadatasToSchemas } from 'class-validator-jsonschema';

export function generateSwaggerSpec() {
  const storage = getMetadataArgsStorage();
  const schemas = validationMetadatasToSchemas({
    refPointerPrefix: '#/components/schemas/',
  });

  return routingControllersToSpec(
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
      servers: [
        {
          url: 'http://localhost:4000',
          description: 'Development server',
        },
        {
          url: 'https://fintech-onboarding-api-in-stg.int.zoworld.app',
          description: 'Staging server',
        },
        {
          url: 'https://api.pehchan.com',
          description: 'Production server',
        },
      ],
      components: {
        securitySchemes: {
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
          name: 'Authentication',
          description: 'Login and OTP verification endpoints',
        },
        {
          name: 'User Onboarding',
          description: 'Complete KYC onboarding flow for users',
        },
        {
          name: 'PAN Verification',
          description: 'PAN card verification endpoints',
        },
        {
          name: 'Aadhaar Verification',
          description: 'Aadhaar card verification endpoints',
        },
        {
          name: 'Bank Verification',
          description: 'Bank account verification via Penny Drop and RPD',
        },
        {
          name: 'Workflows',
          description: 'Liveness detection and document workflows',
        },
        {
          name: 'E-Sign',
          description: 'Electronic signature and document signing',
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
      ],
    }
  );
}
