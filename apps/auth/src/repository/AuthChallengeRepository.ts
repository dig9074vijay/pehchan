import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { AuthChallenge, AuthChallengeStatus } from '../entity/AuthChallenge';
import { ORMConnectionManager } from '../manager/ORMConnectionManager';

@Service()
export class AuthChallengeRepository {
  #repository: Repository<AuthChallenge>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', AuthChallenge);
    if (!repo) {
      throw new Error('Failed to initialize AuthChallengeRepository: master connection not found');
    }
    this.#repository = repo;
  }

  async findById(id: string): Promise<AuthChallenge | null> {
    return await this.#repository.findOne({ where: { id } });
  }

  async create(challenge: Partial<AuthChallenge>): Promise<AuthChallenge> {
    const entity = this.#repository.create(challenge);
    return await this.#repository.save(entity);
  }

  async save(challenge: AuthChallenge): Promise<AuthChallenge> {
    return await this.#repository.save(challenge);
  }

  async consumePendingChallenge(id: string): Promise<boolean> {
    const result = await this.#repository.update(
      {
        id,
        status: AuthChallengeStatus.PENDING,
      },
      {
        status: AuthChallengeStatus.USED,
        usedAt: new Date(),
      }
    );

    return (result.affected ?? 0) === 1;
  }
}
