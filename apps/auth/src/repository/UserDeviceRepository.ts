import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { UserDevice } from '../entity/UserDevice';
import { UserDeviceStatus } from '../enum/AuthEnum';
import { ORMConnectionManager } from '../manager/ORMConnectionManager';

@Service()
export class UserDeviceRepository {
  #repository: Repository<UserDevice>;

  constructor(private ormConnectionManager: ORMConnectionManager) {
    const repo = this.ormConnectionManager.fetchVanillaDataSourceRepository('master', UserDevice);
    if (!repo) {
      throw new Error('Failed to initialize UserDeviceRepository: master connection not found');
    }
    this.#repository = repo;
  }

  async findById(id: string): Promise<UserDevice | null> {
    return await this.#repository.findOne({ where: { id } });
  }

  async findActiveById(id: string): Promise<UserDevice | null> {
    return await this.#repository.findOne({ where: { id, status: UserDeviceStatus.ACTIVE } });
  }

  async findActiveForUserDevice(userId: string, deviceId: string): Promise<UserDevice | null> {
    return await this.#repository.findOne({
      where: {
        userId,
        deviceId,
        status: UserDeviceStatus.ACTIVE,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findActiveByUserId(userId: string): Promise<UserDevice[]> {
    return await this.#repository.find({
      where: {
        userId,
        status: UserDeviceStatus.ACTIVE,
      },
    });
  }

  async create(device: Partial<UserDevice>): Promise<UserDevice> {
    const entity = this.#repository.create(device);
    return await this.#repository.save(entity);
  }

  async save(device: UserDevice): Promise<UserDevice> {
    return await this.#repository.save(device);
  }
}
