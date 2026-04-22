import swaggerJsdoc from 'swagger-jsdoc';

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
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
        url: 'http://localhost:3000',
        description: 'Development server',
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
        Application: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'APP_123456',
            },
            phone: {
              type: 'string',
              example: '9876543210',
            },
            email: {
              type: 'string',
              example: 'user@example.com',
            },
            pan: {
              type: 'string',
              example: 'ABCDE1234F',
            },
            name: {
              type: 'string',
              example: 'JOHN DOE',
            },
            currentStep: {
              type: 'string',
              example: 'pan_verification',
            },
            nextStep: {
              type: 'string',
              example: 'aadhaar_verification',
            },
            isPanVerified: {
              type: 'boolean',
              example: true,
            },
            isEmailVerified: {
              type: 'boolean',
              example: true,
            },
            isBankAccountVerified: {
              type: 'boolean',
              example: false,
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
    ],
  },
  apis: ['./src/controllers/*.ts', './src/controllers/**/*.ts', './src/docs/*.ts', './src/index.ts'],
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);
