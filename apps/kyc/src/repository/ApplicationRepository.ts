import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { Applications } from '../Entity/Applications';
import { IApplicationRepository } from '../interfaces/ApplicationRepository';
import { ORMConnectionManager } from './ORMConnectionManager';

@Service()
export class ApplicationRepository implements IApplicationRepository {
  private repository: Repository<Applications>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', Applications);
    if (!repo) {
      throw new Error('Failed to initialize ApplicationRepository: master connection not found');
    }
    this.repository = repo;
  }

  async findById(id: string): Promise<Applications | null> {
    return await this.repository.findOne({
      where: { id },
    });
  }

  async findByPhone(phone: string): Promise<Applications | null> {
    return await this.repository.findOne({
      where: { phone },
      order: { createdAt: 'DESC' },
    });
  }

  async findByUserId(userId: string): Promise<Applications | null> {
    return await this.repository.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findByPan(pan: string): Promise<Applications | null> {
    return await this.repository.findOne({
      where: { pan },
      order: { createdAt: 'DESC' },
    });
  }

  async findByEmail(email: string): Promise<Applications | null> {
    return await this.repository.findOne({
      where: { email },
      order: { createdAt: 'DESC' },
    });
  }

  async create(application: Partial<Applications>): Promise<Applications> {
    const newApplication = this.repository.create(application);
    return await this.repository.save(newApplication);
  }

  async update(id: string, application: Partial<Applications>): Promise<Applications | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }
    Object.assign(existing, application);
    return await this.repository.save(existing);
  }

  async save(application: Applications): Promise<Applications> {
    return await this.repository.save(application);
  }

  async findIncompleteApplications(limit: number = 100): Promise<Applications[]> {
    return await this.repository.find({
      where: { isApplicationCompleted: false },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async findByCurrentStep(step: string): Promise<Applications[]> {
    return await this.repository.find({
      where: { currentStep: step },
      order: { createdAt: 'DESC' },
    });
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.repository.softDelete(id);
    return (result.affected ?? 0) > 0;
  }

  async findByField(fieldName: string, value: any): Promise<Applications | null> {
    return await this.repository.findOne({
      where: { [fieldName]: value } as any,
      order: { createdAt: 'DESC' },
    });
  }
}
