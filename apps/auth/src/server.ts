import 'reflect-metadata';
import dotenv from 'dotenv';
import express from 'express';
import { useContainer, useExpressServer } from 'routing-controllers';
import { Container } from 'typedi';
import http from 'http';
import process from 'process';
import swaggerUi from 'swagger-ui-express';
import { generateSwaggerSpec } from './config/swagger';
import { RateLimitErrorHandler } from './middlewares/RateLimitErrorHandler';
import { ORMConnectionManager } from './manager/ORMConnectionManager';
import { DATABASE_CONNECTIONS } from './ORMConfig';
import { AuthController } from './controllers/AuthController';
import { InternalController } from './controllers/InternalController';
import { AppConfigController } from './controllers/AppConfigController';
import { RedisService } from './services/RedisService';

/** public facing apis should be registered on this port */
export class ApplicationServer {
  public static async createServer() {
    dotenv.config({ path: `.env.${process.env.NODE_ENV}` });
    const app = express();

    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    useContainer(Container);

    await Container.get(ORMConnectionManager).initializeConnection(DATABASE_CONNECTIONS);
    console.log('Database service initialized');
    Container.get(RedisService).initialize();
    console.log('Redis service initialized');

    useExpressServer(app, {
      cors: {
        origin: [],
        methods: 'GET,POST,PATCH',
        credentials: true,
      },
      routePrefix: '/auth',
      controllers: [AuthController, InternalController, AppConfigController],
      middlewares: [RateLimitErrorHandler],
      defaultErrorHandler: false,
      validation: true,
    });

    // Generate swagger spec AFTER controllers are registered
    const swaggerSpec = generateSwaggerSpec();

    // Swagger UI setup
    app.use(
      '/api-docs',
      swaggerUi.serve,
      swaggerUi.setup(swaggerSpec, {
        customCss: '.swagger-ui .topbar { display: none } body { min-width: 1200px !important; }',
        customSiteTitle: 'Pehchan Auth API Documentation',
      })
    );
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
      await Container.get(ORMConnectionManager).closeConnection();
      console.error(`Database connections closed...`);
      await Container.get(RedisService).disconnect();
      console.error(`Redis connection closed...`);

      server.close(() => {
        console.error(`HTTP server closed...`);
        process.exit(0);
      });
      console.error(`ApplicationServer.cleanupAll: completed...`);
    });
  }
}

ApplicationServer.createServer();
