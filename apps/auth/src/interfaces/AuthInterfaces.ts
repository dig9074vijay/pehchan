import { User } from '../entity/User';

export interface IAuthRepository {
  findById(id: string): Promise<User | null>;
  findByMobileNumber(mobileNumber: string): Promise<User | null>;
  findByUserId(userId: string): Promise<User | null>;
  create(user: Partial<User>): Promise<User>;
  update(id: string, user: Partial<User>): Promise<User | null>;
  save(user: User): Promise<User>;
  softDelete(id: string): Promise<boolean>;
}
