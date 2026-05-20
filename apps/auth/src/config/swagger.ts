import { getMetadataArgsStorage } from 'routing-controllers';
import { routingControllersToSpec } from 'routing-controllers-openapi';
import { validationMetadatasToSchemas } from 'class-validator-jsonschema';

export function generateSwaggerSpec() {
  const storage = getMetadataArgsStorage();
  const schemas = validationMetadatasToSchemas({ refPointerPrefix: '#/components/schemas/' });

  return routingControllersToSpec(
    storage,
    {
      routePrefix: '/auth',
    },
    {
      openapi: '3.0.0',
      info: {
        title: 'Pehchan Auth API',
        version: '1.0.0',
        description: 'Authentication Service API Documentation',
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
          url: 'https://fintech-auth-api-in-stg.int.zoworld.app/',
          description: 'Staging server',
        },
      ],
      components: {
        securitySchemes: {
          BearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Access token obtained from /auth/verify-otp or MPIN/biometric verify',
          },
        },
        schemas: {
          // Auto-generated from DTO classes decorated with class-validator
          ...schemas,
        },
        parameters: {
          XDeviceId: {
            in: 'header',
            name: 'x-device-id',
            required: true,
            schema: { type: 'string' },
            example: 'device-uuid-1234',
            description: 'Unique device identifier',
          },
          XDeviceType: {
            in: 'header',
            name: 'x-device-type',
            required: true,
            schema: { type: 'string', enum: ['android', 'ios'] },
            example: 'android',
          },
          XDeviceModel: {
            in: 'header',
            name: 'x-device-model',
            required: true,
            schema: { type: 'string' },
            example: 'Samsung Galaxy S21',
          },
          XOsVersion: {
            in: 'header',
            name: 'x-os-version',
            required: true,
            schema: { type: 'string' },
            example: '13.0',
          },
          XAppVersion: {
            in: 'header',
            name: 'x-app-version',
            required: true,
            schema: { type: 'string' },
            example: '1.2.3',
          },
          XSessionToken: {
            in: 'header',
            name: 'x-session-token',
            required: true,
            schema: { type: 'string' },
            example: 'sess_01HXYZ123',
            description: 'Session token received from verify-otp',
          },
        },
      },
      tags: [
        { name: 'Health', description: 'Service health check' },
        { name: 'App Config', description: 'App configuration endpoints for launch and splash screens' },
        { name: 'OTP', description: 'OTP send, resend and verification' },
        { name: 'MPIN', description: 'MPIN device registration and challenge-response authentication' },
        { name: 'Biometric', description: 'Biometric key registration and challenge-response authentication' },
        { name: 'Session', description: 'Token management — refresh, verify, logout' },
      ],
    }
  );
}
