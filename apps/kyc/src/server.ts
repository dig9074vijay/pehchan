import 'reflect-metadata';
import 'dotenv/config';
import express from 'express';
import { useExpressServer, useContainer } from 'routing-controllers';
import { Container } from 'typedi';
import http from 'http';
import process from 'process';
import multer from 'multer';
import swaggerUi from 'swagger-ui-express';
import { generateSwaggerSpec } from './config/swagger';
import { KYCController } from './controllers/KYCController';
import { OnboardingController } from './controllers/OnboardingController';
import { OnboardingPublicController } from './controllers/OnboardingPublicController';
import { UtilityController } from './controllers/UtilityController';
import { EmployeeController } from './controllers/EmployeeController';
import { ReKYCController } from './controllers/ReKYCController';
import { AdminController } from './controllers/AdminController';
import { AnalyticsController } from './controllers/AnalyticsController';
import { InternalController } from './controllers/InternalController';
import { RateLimitErrorHandler } from './middlewares/RateLimitErrorHandler';
import { createRedisConnection } from './utils/RedisClientManager';
import { ORMConnectionManager } from './repository/ORMConnectionManager';
import { DATABASE_CONNECTIONS } from './ORMConfig';

/** public facing apis should be registered on this port */
export class ApplicationServer {
  public static async createServer() {
    useContainer(Container);

    // Initialize Redis client
    await createRedisConnection();
    await Container.get(ORMConnectionManager).initializeConnection(DATABASE_CONNECTIONS);
    console.log('Redis client initialized');

    // Configure multer for file uploads
    const upload = multer({ storage: multer.memoryStorage() });

    // Create Express app first
    const app: express.Application = express();

    // Add multer middleware BEFORE routing-controllers registers routes
    app.use(upload.any());

    // Now configure routing-controllers with the existing app
    useExpressServer(app, {
      cors: {
        origin: [],
        methods: 'GET,POST,PATCH',
        credentials: true,
      },
      routePrefix: '/onboarding',
      controllers: [
        KYCController,
        OnboardingController,
        OnboardingPublicController,
        UtilityController,
        EmployeeController,
        ReKYCController,
        AdminController,
        AnalyticsController,
        InternalController,
      ],
      middlewares: [RateLimitErrorHandler],
      defaultErrorHandler: false,
    });

    // Generate swagger spec AFTER controllers are registered
    const swaggerSpec = generateSwaggerSpec();

    // Swagger UI setup
    app.use(
      '/api-docs',
      swaggerUi.serve,
      swaggerUi.setup(swaggerSpec, {
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'Pehchan KYC API Documentation',
      })
    );

    // Swagger JSON endpoint
    app.get('/api-docs.json', (_req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.send(swaggerSpec);
    });

    const appPort = process.env.APP_PORT || 3000;
    const server = app.listen(appPort, function () {
      console.log(`App is listening on port ${appPort}`);
      console.log(`📚 Swagger API Documentation: http://localhost:${appPort}/api-docs`);
      console.log(`📄 Swagger JSON: http://localhost:${appPort}/api-docs.json`);
    });

    server.keepAliveTimeout = Number(61 * 1000);

    await this.cleanupAll(server);
  }

  private static async cleanupAll(server: http.Server) {
    process.on('SIGTERM', async () => {
      console.error(`ApplicationServer.cleanupAll: called...`);

      // Disconnect Redis
      const { redisClientManager } = await import('./utils/RedisClientManager');
      await redisClientManager.disconnect();
      console.error(`Redis disconnected...`);

      server.close(() => {
        console.error(`HTTP server closed...`);
        process.exit(0);
      });
      console.error(`ApplicationServer.cleanupAll: completed...`);
    });
  }
}

ApplicationServer.createServer();
