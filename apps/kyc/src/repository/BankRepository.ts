import { Service } from 'typedi';
import { Like, Repository } from 'typeorm';
import { Banks } from '../Entity/Banks';
import { ORMConnectionManager } from './ORMConnectionManager';

@Service()
export class BankRepository {
  private repository: Repository<Banks>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', Banks);
    if (!repo) {
      throw new Error('Failed to initialize BankRepository: master connection not found');
    }
    this.repository = repo;
  }

  async findById(id: string): Promise<Banks | null> {
    return await this.repository.findOne({
      where: { id },
    });
  }

  async findByCode(code: string): Promise<Banks | null> {
    return await this.repository.findOne({
      where: { code },
    });
  }

  async findAll(active?: boolean): Promise<Banks[]> {
    if (active !== undefined) {
      return await this.repository.find({
        where: { active },
        order: { name: 'ASC' },
      });
    }
    return await this.repository.find({
      order: { name: 'ASC' },
    });
  }

  async searchByName(query: string): Promise<Banks[]> {
    return await this.repository.find({
      where: { name: Like(`%${query.toUpperCase()}%`), active: true },
      order: { name: 'ASC' },
    });
  }

  async create(bank: Partial<Banks>): Promise<Banks> {
    const newBank = this.repository.create(bank);
    return await this.repository.save(newBank);
  }

  async update(id: string, bank: Partial<Banks>): Promise<Banks | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }
    Object.assign(existing, bank);
    return await this.repository.save(existing);
  }

  async save(bank: Banks): Promise<Banks> {
    return await this.repository.save(bank);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
