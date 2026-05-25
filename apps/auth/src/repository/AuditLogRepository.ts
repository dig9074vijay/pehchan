import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { AuditLog } from '../entity/AuditLog';
import { ORMConnectionManager } from '../manager/ORMConnectionManager';

@Service()
export class AuditLogRepository {
  #repository: Repository<AuditLog>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', AuditLog);
    if (!repo) {
      throw new Error('Failed to initialize AuditLogRepository: master connection not found');
    }
    this.#repository = repo;
  }

  async create(auditLog: Partial<AuditLog>): Promise<AuditLog> {
    const entity = this.#repository.create(auditLog);
    return await this.#repository.save(entity);
  }
}
