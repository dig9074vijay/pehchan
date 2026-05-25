import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { AuthSession, SessionStatus } from '../entity/AuthSession';
import { ORMConnectionManager } from '../manager/ORMConnectionManager';

@Service()
export class AuthSessionRepository {
  #repository: Repository<AuthSession>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', AuthSession);
    if (!repo) {
      throw new Error('Failed to initialize AuthSessionRepository: master connection not found');
    }
    this.#repository = repo;
  }

  async findById(id: string): Promise<AuthSession | null> {
    return await this.#repository.findOne({ where: { id } });
  }

  async findActiveById(id: string): Promise<AuthSession | null> {
    return await this.#repository.findOne({ where: { id, status: SessionStatus.ACTIVE } });
  }

  async findActiveByUserId(userId: string): Promise<AuthSession[]> {
    return await this.#repository.find({ where: { userId, status: SessionStatus.ACTIVE } });
  }

  async create(session: Partial<AuthSession>): Promise<AuthSession> {
    const entity = this.#repository.create(session);
    return await this.#repository.save(entity);
  }

  async save(session: AuthSession): Promise<AuthSession> {
    return await this.#repository.save(session);
  }
}
