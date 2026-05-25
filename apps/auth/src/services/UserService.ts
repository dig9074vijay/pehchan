import { Service, Inject } from 'typedi';
import { UserRepository } from '../repository/UserRepository';
import { User } from '../entity/User';
import { UserDetailsResponse } from '../dto/auth.dto';

@Service()
export class UserService {
  @Inject()
  private userRepository!: UserRepository;

  async getUserById(userId: string): Promise<UserDetailsResponse | null> {
    const user: User | null = await this.userRepository.findById(userId);
    if (!user) {
      return null;
    }
    return {
      userId: user.userId,
      name: user.name ?? null,
      mobileNumber: user.mobileNumber,
      email: user.email ?? null,
      UCC: user.UCC ?? null,
      pan: user.pan ?? null,
    };
  }
}
