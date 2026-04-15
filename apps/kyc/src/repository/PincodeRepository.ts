import { Service } from 'typedi';
import { Like, Repository } from 'typeorm';
import { Pincodes } from '../Entity/Pincodes';
import { ORMConnectionManager } from './ORMConnectionManager';

@Service()
export class PincodeRepository {
  private repository: Repository<Pincodes>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', Pincodes);
    if (!repo) {
      throw new Error('Failed to initialize PincodeRepository: master connection not found');
    }
    this.repository = repo;
  }

  async findByPincode(pincode: string): Promise<Pincodes | null> {
    return await this.repository.findOne({
      where: { pincode },
    });
  }

  async findByCity(city: string): Promise<Pincodes[]> {
    return await this.repository.find({
      where: { city: Like(`%${city}%`), active: true },
      order: { pincode: 'ASC' },
    });
  }

  async findByState(state: string): Promise<Pincodes[]> {
    return await this.repository.find({
      where: { state: Like(`%${state}%`), active: true },
      order: { pincode: 'ASC' },
    });
  }

  async findAll(): Promise<Pincodes[]> {
    return await this.repository.find({
      where: { active: true },
      order: { pincode: 'ASC' },
    });
  }

  async create(pincode: Partial<Pincodes>): Promise<Pincodes> {
    const newPincode = this.repository.create(pincode);
    return await this.repository.save(newPincode);
  }

  async update(pincode: string, data: Partial<Pincodes>): Promise<Pincodes | null> {
    const existing = await this.findByPincode(pincode);
    if (!existing) {
      return null;
    }
    Object.assign(existing, data);
    return await this.repository.save(existing);
  }

  async save(pincode: Pincodes): Promise<Pincodes> {
    return await this.repository.save(pincode);
  }

  async delete(pincode: string): Promise<boolean> {
    const result = await this.repository.delete(pincode);
    return (result.affected ?? 0) > 0;
  }
}
