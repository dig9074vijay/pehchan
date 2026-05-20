import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { User } from '../entity/User';
import { ORMConnectionManager } from '../manager/ORMConnectionManager';

@Service()
export class UserRepository {
  #repository: Repository<User>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', User);
    if (!repo) {
      throw new Error('Failed to initialize UserRepository: master connection not found');
    }
    this.#repository = repo;
  }

  async findById(userId: string): Promise<User | null> {
    return await this.#repository.findOne({ where: { userId } });
  }

  async findByMobileNumber(mobileNumber: string): Promise<User | null> {
    return await this.#repository.findOne({ where: { mobileNumber } });
  }

  async findByUCC(UCC: string): Promise<User | null> {
    return await this.#repository.findOne({ where: { UCC } });
  }

  async findByPan(pan: string): Promise<User | null> {
    return await this.#repository.findOne({ where: { pan } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.#repository.findOne({ where: { email } });
  }

  async create(user: Partial<User>): Promise<User> {
    const newUser = this.#repository.create(user);
    return await this.#repository.save(newUser);
  }

  async update(userId: string, user: Partial<User>): Promise<User | null> {
    const existingUser = await this.findById(userId);
    if (!existingUser) {
      return null;
    }
    Object.assign(existingUser, user);
    return await this.#repository.save(existingUser);
  }

  async save(user: User): Promise<User> {
    return await this.#repository.save(user);
  }
}
