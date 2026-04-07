import { DataSource } from 'typeorm';
import { DATABASE_CONNECTIONS } from './ORMConfig';

// Use master connection configuration from ORMConfig
export const AppDataSource = new DataSource(DATABASE_CONNECTIONS[0].dataSource);

export default AppDataSource;
