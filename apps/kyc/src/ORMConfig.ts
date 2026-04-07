/*
 *   created by mohdwaseem
 *   created on 01/04/26
 *   Time: 1:16pm
 *   To change this template use File | Settings | File and Code Templates.
 */

import { DataSourceOptions } from 'typeorm';
import { DEVELOPMENT, nodeEnv, PRODUCTION } from './constants/AppConstants';
import 'dotenv/config';
export const DATABASE_CONNECTIONS = [
  {
    connectionName: 'master',
    dataSource: {
      type: 'postgres',
      host: process.env.DB_HOST!,
      port: Number(process.env.DB_PORT),
      username: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      synchronize: false,
      migrationsRun: false,
      logging: nodeEnv != PRODUCTION,
      entities: [nodeEnv === DEVELOPMENT ? 'src/Entity/**/*.ts' : 'dist/Entity/**/*.js'],
      migrations: [nodeEnv === DEVELOPMENT ? 'src/migrations/**/*.ts' : 'dist/migrations/**/*.js'],
      subscribers: [nodeEnv === DEVELOPMENT ? 'src/subscribers/**/*.ts' : 'dist/subscribers/**/*.js'],
      extra: {
        poolSize: 20,
        connectionTimeoutMillis: 5000,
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
  //         password: process.env.REPLICA_DB_PASS || "walletpass",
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
