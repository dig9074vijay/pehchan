import 'reflect-metadata';
import 'dotenv/config';
import express from 'express';
import { createExpressServer, useContainer } from 'routing-controllers';
import { Container } from 'typedi';
import http from 'http';
import process from 'process';
import { KYCController } from './controllers/KYCController';
import { RateLimitErrorHandler } from './middlewares/RateLimitErrorHandler';
import { RedisService } from './services/RedisService';
import { ORMConnectionManager } from './repository/ORMConnectionManager';
import { DATABASE_CONNECTIONS } from './ORMConfig';

/** public facing apis should be registered on this port */
export class ApplicationServer {
  public static async createServer() {
    useContainer(Container);

    // Initialize Redis service
    const redisService = Container.get(RedisService);
    await Container.get(ORMConnectionManager).initializeConnection(DATABASE_CONNECTIONS);
    redisService.initialize();
    console.log('Redis service initialized');

    const app: express.Application = createExpressServer({
      cors: {
        origin: [],
        methods: 'GET,POST,PATCH',
        credentials: true,
      },
      routePrefix: '/onboarding',
      controllers: [KYCController],
      middlewares: [RateLimitErrorHandler],
      defaultErrorHandler: false,
    });

    const appPort = process.env.APP_PORT || 3000;
    const server = app.listen(appPort, function () {
      console.log(`App is listening on port ${appPort}`);
    });

    server.keepAliveTimeout = Number(61 * 1000);

    await this.cleanupAll(server, redisService);
  }

  private static async cleanupAll(server: http.Server, redisService: RedisService) {
    process.on('SIGTERM', async () => {
      console.error(`ApplicationServer.cleanupAll: called...`);

      // Disconnect Redis
      await redisService.disconnect();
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
