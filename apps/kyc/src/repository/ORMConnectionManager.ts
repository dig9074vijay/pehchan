/*
 *   created by mohdwaseem
 *   created on 01/04/26
 *   Time: 1:16pm
 *   To change this template use File | Settings | File and Code Templates.
 */

import { DataSource, DataSourceOptions, EntityTarget, ObjectLiteral, QueryRunner, Repository } from 'typeorm';
import { Service } from 'typedi';

@Service()
export class ORMConnectionManager {
  private dataSourceMap: Map<string, DataSource>;

  constructor() {
    this.dataSourceMap = new Map<string, DataSource>();
  }

  public async initializeConnection(dataSourceList: { connectionName: string; dataSource: DataSourceOptions }[]) {
    console.error('ORMConnectionManager.initializeConnection: started...');
    for (const dataSourceOption of dataSourceList) {
      this.dataSourceMap.set(dataSourceOption.connectionName, new DataSource(dataSourceOption.dataSource));
    }
    for (const dataSource of this.dataSourceMap.values()) {
      await dataSource.initialize();
    }
    console.error('ORMConnectionManager.initializeConnection: completed...');
  }

  public async closeConnection() {
    console.error('ORMConnectionManager.closeConnection: started...');
    for (const dataSource of this.dataSourceMap.values()) {
      await dataSource.destroy();
    }
    console.error('ORMConnectionManager.closeConnection: completed...');
  }

  public createDataSourceQueryRunner(connectionName: string): QueryRunner | undefined {
    return this.dataSourceMap.get(connectionName)?.createQueryRunner();
  }

  public fetchVanillaDataSourceRepository<T extends ObjectLiteral>(
    connectionName: string,
    target: EntityTarget<T>
  ): Repository<T> | undefined {
    return this.dataSourceMap.get(connectionName)?.getRepository(target);
  }
}
