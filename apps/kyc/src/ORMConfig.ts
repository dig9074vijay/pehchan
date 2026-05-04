/*
 *   created by mohdwaseem
 *   created on 01/04/26
 *   Time: 1:16pm
 *   To change this template use File | Settings | File and Code Templates.
 */

import { DataSourceOptions } from 'typeorm';
import { DEVELOPMENT, nodeEnv, PRODUCTION } from './constants/AppConstants';
import * as path from 'path';
import 'dotenv/config';

export const DATABASE_CONNECTIONS = [
  {
    connectionName: 'master',
    dataSource: {
      type: 'postgres',
      host: process.env.DB_HOST!,
      port: Number(process.env.DB_PORT),
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      synchronize: false,
      migrationsRun: false,
      logging: nodeEnv != PRODUCTION,
      entities: [nodeEnv === DEVELOPMENT ? path.join(__dirname, 'Entity/**/*.ts') : path.join(__dirname, 'Entity/**/*.js')],
      migrations: [nodeEnv === DEVELOPMENT ? path.join(__dirname, 'migrations/**/*.ts') : path.join(__dirname, 'migrations/**/*.js')],
      subscribers: [nodeEnv === DEVELOPMENT ? path.join(__dirname, 'subscribers/**/*.ts') : path.join(__dirname, 'subscribers/**/*.js')],
      ssl: nodeEnv === DEVELOPMENT ? false : true,
      extra: {
        ssl:
          nodeEnv === DEVELOPMENT
            ? false
            : {
                rejectUnauthorized: false,
              },
        poolSize: 100,
        connectionTimeoutMillis: 10000,
      },
    } as DataSourceOptions,
  },
  // {
  //     connectionName: "replica",
  //     dataSource: {
  //         type: "postgres",
  //         host: process.env.REPLICA_DB_HOST,
  //         port: Number(process.env.REPLICA_DB_PORT),
  //         username: process.env.REPLICA_DB_USER,
  //         password: process.env.REPLICA_DB_PASSWORD || "walletpass",
  //         database: process.env.REPLICA_DB_NAME,
  //         synchronize: false,
  //         migrationsRun: false,
  //         logging: nodeEnv != PRODUCTION,
  //         entities: [nodeEnv === "develop" ? "src/entity/**/*.ts" : "dist/entity/**/*.js"],
  //         migrations: [nodeEnv === "develop" ? "src/migration/**/*.ts" : "dist/migration/**/*.js"],
  //         subscribers: [nodeEnv === "develop" ? "src/subscriber/**/*.ts" : "dist/subscriber/**/*.js"],
  //         extra: {
  //             poolSize: 20,
  //             connectionTimeoutMillis: 2000
  //         }
  //     } as DataSourceOptions
  // }
];
