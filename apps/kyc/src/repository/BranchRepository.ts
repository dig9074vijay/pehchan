import { Service } from 'typedi';
import { Like, Repository } from 'typeorm';
import { Branches } from '../Entity/Branches';
import { ORMConnectionManager } from './ORMConnectionManager';

@Service()
export class BranchRepository {
  private repository: Repository<Branches>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', Branches);
    if (!repo) {
      throw new Error('Failed to initialize BranchRepository: master connection not found');
    }
    this.repository = repo;
  }

  async findById(id: string): Promise<Branches | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['bank'],
    });
  }

  async findByIfsc(ifsc: string): Promise<Branches | null> {
    return await this.repository.findOne({
      where: { ifsc },
      relations: ['bank'],
    });
  }

  async findByBankId(bankId: string): Promise<Branches[]> {
    return await this.repository.find({
      where: { bankId, active: true },
      relations: ['bank'],
      order: { branch: 'ASC' },
    });
  }

  async findByBankCode(bankCode: string): Promise<Branches[]> {
    return await this.repository
      .createQueryBuilder('branches')
      .leftJoinAndSelect('branches.bank', 'bank')
      .where('bank.code = :bankCode', { bankCode })
      .andWhere('branches.active = :active', { active: true })
      .orderBy('branches.branch', 'ASC')
      .getMany();
  }

  async searchByBranch(query: string, bankId?: string): Promise<Branches[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('branches')
      .leftJoinAndSelect('branches.bank', 'bank')
      .where('UPPER(branches.branch) LIKE :query', { query: `%${query.toUpperCase()}%` })
      .andWhere('branches.active = :active', { active: true });

    if (bankId) {
      queryBuilder.andWhere('branches.bank_id = :bankId', { bankId });
    }

    return await queryBuilder.orderBy('branches.branch', 'ASC').getMany();
  }

  async findByCity(city: string): Promise<Branches[]> {
    return await this.repository.find({
      where: { city: Like(`%${city.toUpperCase()}%`), active: true },
      relations: ['bank'],
      order: { branch: 'ASC' },
    });
  }

  async create(branch: Partial<Branches>): Promise<Branches> {
    const newBranch = this.repository.create(branch);
    return await this.repository.save(newBranch);
  }

  async update(id: string, branch: Partial<Branches>): Promise<Branches | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }
    Object.assign(existing, branch);
    return await this.repository.save(existing);
  }

  async save(branch: Branches): Promise<Branches> {
    return await this.repository.save(branch);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
