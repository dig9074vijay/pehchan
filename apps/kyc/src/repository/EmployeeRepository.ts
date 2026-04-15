import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { Employees } from '../Entity/Employees';
import { ORMConnectionManager } from './ORMConnectionManager';

@Service()
export class EmployeeRepository {
  private repository: Repository<Employees>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', Employees);
    if (!repo) {
      throw new Error('Failed to initialize EmployeeRepository: master connection not found');
    }
    this.repository = repo;
  }

  async findById(id: string): Promise<Employees | null> {
    return await this.repository.findOne({
      where: { id },
    });
  }

  async findByMobile(mobile: string): Promise<Employees | null> {
    return await this.repository.findOne({
      where: { mobile },
    });
  }

  async findByEmail(email: string): Promise<Employees | null> {
    return await this.repository.findOne({
      where: { email },
    });
  }

  async findAll(active?: boolean): Promise<Employees[]> {
    if (active !== undefined) {
      return await this.repository.find({
        where: { active },
        order: { createdAt: 'DESC' },
      });
    }
    return await this.repository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async create(employee: Partial<Employees>): Promise<Employees> {
    const newEmployee = this.repository.create(employee);
    return await this.repository.save(newEmployee);
  }

  async update(id: string, employee: Partial<Employees>): Promise<Employees | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }
    Object.assign(existing, employee);
    return await this.repository.save(existing);
  }

  async save(employee: Employees): Promise<Employees> {
    return await this.repository.save(employee);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
