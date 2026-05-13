import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { User } from '../entity/User';
import { IAuthRepository } from '../interfaces/AuthInterfaces';
import { ORMConnectionManager } from '../manager/ORMConnectionManager';

@Service()
export class AuthRepository implements IAuthRepository {
  #repository: Repository<User>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', User);
    if (!repo) {
      throw new Error('Failed to initialize AuthRepository: master connection not found');
    }
    this.#repository = repo;
  }

  async findById(id: string): Promise<User | null> {
    return await this.#repository.findOne({
      where: { userId: id },
    });
  }

  async findByMobileNumber(mobileNumber: string): Promise<User | null> {
    return await this.#repository.findOne({
      where: { mobileNumber },
    });
  }

  async findByUserId(userId: string): Promise<User | null> {
    return await this.#repository.findOne({
      where: { userId },
    });
  }

  async create(user: Partial<User>): Promise<User> {
    const newUser = this.#repository.create(user);
    return await this.#repository.save(newUser);
  }

  async update(id: string, user: Partial<User>): Promise<User | null> {
    const existingUser = await this.findById(id);
    if (!existingUser) {
      return null;
    }
    Object.assign(existingUser, user);
    return await this.#repository.save(existingUser);
  }

  async save(user: User): Promise<User> {
    return await this.#repository.save(user);
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.#repository.softDelete(id);
    return (result.affected ?? 0) > 0;
  }
}
