/*
 *   created by mohdwaseem
 *   created on 01/04/26
 *   Time: 1:16pm
 *   To change this template use File | Settings | File and Code Templates.
 */

import { DataSourceOptions } from 'typeorm';
import { DEVELOPMENT, nodeEnv, PRODUCTION } from './constants/AppConstants';
import dotenv from 'dotenv';

dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

// Validate required environment variables
const requiredVars = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASS', 'DB_NAME'];
const missing = requiredVars.filter((v) => !process.env[v]);
if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

export const DATABASE_CONNECTIONS = [
  {
    connectionName: 'master',
    dataSource: {
      type: 'postgres',
      host: process.env.DB_HOST!,
      port: Number(process.env.DB_PORT),
      username: process.env.DB_USER!,
      password: process.env.DB_PASS!,
      database: process.env.DB_NAME!,
      synchronize: process.env.DB_SYNC === 'true',
      migrationsRun: false,
      logging: nodeEnv != PRODUCTION,
      entities: [__dirname + '/entity/**/*.{js,ts}'],
      migrations: [__dirname + '/migrations/**/*.{js,ts}'],
      subscribers: [__dirname + '/subscribers/**/*.{js,ts}'],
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
