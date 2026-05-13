import swaggerJsdoc from 'swagger-jsdoc';

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.1.0',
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
        url: 'http://localhost:3000',
        description: 'Development server',
      },
      {
        url: 'https://auth.pehchan.com',
        description: 'Production server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Access token obtained from verify-otp',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              example: 'Error message',
            },
          },
        },
        DeviceHeaders: {
          type: 'object',
          description: 'Device metadata headers required for mobile endpoints',
          properties: {
            'x-device-id': {
              type: 'string',
              description: 'Unique device identifier',
              example: 'device-uuid-1234',
            },
            'x-device-type': {
              type: 'string',
              enum: ['android', 'ios'],
              example: 'android',
            },
            'x-device-model': {
              type: 'string',
              example: 'Samsung Galaxy S21',
            },
            'x-os-version': {
              type: 'string',
              example: '13.0',
            },
            'x-app-version': {
              type: 'string',
              example: '1.2.3',
            },
          },
        },
        TokenResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'OTP verified successfully' },
            authToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            sessionToken: { type: 'string', example: 'sess_01HXYZ123' },
            sessionId: { type: 'string', example: '01HXYZ123' },
            tokenType: { type: 'string', example: 'Bearer' },
            expiresIn: { type: 'number', example: 900 },
            refreshExpiresIn: { type: 'number', example: 2592000 },
            user: {
              type: 'object',
              properties: {
                userId: { type: 'string', example: 'usr_01HXYZ123' },
                mobileNumber: { type: 'string', example: '9876543210' },
              },
            },
          },
        },
      },
    },
    tags: [
      {
        name: 'Health',
        description: 'Service health check',
      },
      {
        name: 'OTP',
        description: 'OTP send, resend and verification',
      },
      {
        name: 'Session',
        description: 'Token management — refresh, verify, logout',
      },
      {
        name: 'User',
        description: 'User account management (internal)',
      },
    ],
  },
  apis: ['./src/docs/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);
