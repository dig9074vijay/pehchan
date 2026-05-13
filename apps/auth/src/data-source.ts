import { DataSource } from 'typeorm';
import { DATABASE_CONNECTIONS } from './ORMConfig';
import dotenv from 'dotenv';

dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

// Use master connection configuration from ORMConfig
const AppDataSource = new DataSource(DATABASE_CONNECTIONS[0].dataSource);

export default AppDataSource;
