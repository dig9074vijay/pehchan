import { Service } from 'typedi';
import { AuthRepository } from '../repository/AuthRepository';
import { User } from '../entity/User';

@Service()
export class UserService {
  constructor(private authRepository: AuthRepository) {}

  async getUserByMobileNumber(mobileNumber: string): Promise<User | null> {
    return await this.authRepository.findByMobileNumber(mobileNumber);
  }

  async getUserById(userId: string): Promise<User | null> {
    return await this.authRepository.findById(userId);
  }

  async createUser(mobileNumber: string, email?: string): Promise<User> {
    const user = await this.authRepository.create({
      mobileNumber,
      email: email,
      blocked: false,
      resetPassword: false,
    });
    return user;
  }

  async saveUser(user: User): Promise<User> {
    return await this.authRepository.save(user);
  }
}
