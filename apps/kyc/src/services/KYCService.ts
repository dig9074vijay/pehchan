import { Inject, Service } from 'typedi';
import { RateLimiter } from '../utils/RateLimiter';
import { RateLimitError } from '../classes/RateLimitError';
import { UserService } from './UserService';

// Rate limit configuration constants
const OTP_RATE_LIMIT_CONFIG = {
  maxRequests: 5,
  windowSeconds: 300, // 5 minutes
  keyPrefix: 'otp_rate_limit',
};

interface LoginCredentials {
  mobile?: string;
}

interface LoginResponse {
  success: boolean;
  token?: string;
  userId?: string;
  message?: string;
  requiresOTP?: boolean;
}

interface OTPVerification {
  userId: string;
  otp: string;
}

@Service()
export class KYCService {
  @Inject()
  private rateLimiter!: RateLimiter;

  @Inject()
  private userService!: UserService;

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      const { mobile } = credentials;

      // Validate input
      if (!mobile) {
        return {
          success: false,
          message: 'Mobile number is required',
        };
      }

      let shouldCreateNewUser = false;

      // TODO: Implement actual database lookup
      const user = await this.userService.checkUserByMobile(mobile);
      if (!user) {
        shouldCreateNewUser = true;
      }
      console.log('User lookup result:', user, 'Should create new user?', shouldCreateNewUser);
      // Mock response - replace with actual authentication logic
      const mockUser = {
        id: user.id,
        mobile: user.mobile,
        isVerified: user.isVerified,
      };

      // TODO: Verify password hash
      // const isValidPassword = await bcrypt.compare(password, user.passwordHash);

      // If user requires OTP verification
      if (!mockUser.isVerified) {
        // Check rate limit before sending OTP
        console.log('Checking rate limit for mobile:', mobile);
        const rateLimitResult = await this.rateLimiter.checkLimit(mobile, OTP_RATE_LIMIT_CONFIG);

        if (!rateLimitResult.allowed) {
          throw new RateLimitError('otp rate limit exceeded', rateLimitResult.resetTime, rateLimitResult.remaining);
        }

        // TODO: Send OTP to user's phone
        // await this.sendOTP(mockUser.id, mobile);

        return {
          success: true,
          requiresOTP: true,
          userId: mockUser.id,
          message: `OTP sent to your registered contact. ${rateLimitResult.remaining} attempts remaining.`,
        };
      }

      // Generate session token
      const token = await this.generateToken(mockUser.id);

      return {
        success: true,
        token,
        userId: mockUser.id,
        message: 'Login successful',
      };
    } catch (error) {
      console.error('Login error:', error);

      // Handle rate limit errors specifically
      if (error instanceof RateLimitError) {
        return {
          success: false,
          message: error.message,
        };
      }

      return {
        success: false,
        message: 'An error occurred during login',
      };
    }
  }

  /**
   * Verify OTP for two-factor authentication
   */
  async verifyOTP(verification: OTPVerification): Promise<LoginResponse> {
    try {
      const { userId, otp } = verification;

      // TODO: Verify OTP from database/cache
      // const isValidOTP = await this.otpRepository.verify(userId, otp);

      // Mock OTP verification
      const isValidOTP = otp === '123456';

      if (!isValidOTP) {
        return {
          success: false,
          message: 'Invalid or expired OTP',
        };
      }

      // Generate session token after successful OTP verification
      const token = await this.generateToken(userId);

      // TODO: Mark user as verified
      // await this.userRepository.updateVerificationStatus(userId, true);

      return {
        success: true,
        token,
        userId,
        message: 'OTP verified successfully',
      };
    } catch (error) {
      console.error('OTP verification error:', error);
      return {
        success: false,
        message: 'An error occurred during OTP verification',
      };
    }
  }

  /**
   * Generate authentication token (JWT)
   */
  private async generateToken(userId: string): Promise<string> {
    // TODO: Implement JWT token generation
    // const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

    // Mock token generation
    const timestamp = Date.now();
    return `mock_token_${userId}_${timestamp}`;
  }

  /**
   * Logout user and invalidate session
   */
  async logout(_token: string): Promise<{ success: boolean; message: string }> {
    try {
      // TODO: Invalidate token in database/cache
      // await this.tokenRepository.invalidate(token);

      return {
        success: true,
        message: 'Logged out successfully',
      };
    } catch (error) {
      console.error('Logout error:', error);
      return {
        success: false,
        message: 'An error occurred during logout',
      };
    }
  }

  /**
   * Validate existing session token
   */
  async validateToken(token: string): Promise<{ valid: boolean; userId?: string }> {
    try {
      // TODO: Verify JWT token
      // const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Mock validation
      const isValid = token.startsWith('mock_token_');

      if (isValid) {
        const userId = token.split('_')[2];
        return { valid: true, userId };
      }

      return { valid: false };
    } catch (error) {
      console.error('Token validation error:', error);
      return { valid: false };
    }
  }

  /**
   * Resend OTP to user
   */
  async resendOTP(_userId: string, mobile: string): Promise<{ success: boolean; message: string }> {
    try {
      // Check rate limit before resending OTP
      const rateLimitResult = await this.rateLimiter.checkLimit(mobile, OTP_RATE_LIMIT_CONFIG);

      if (!rateLimitResult.allowed) {
        throw new RateLimitError('otp rate limit exceeded', rateLimitResult.resetTime, rateLimitResult.remaining);
      }

      // TODO: Generate and send new OTP
      // const otp = await this.generateOTP();
      // await this.otpRepository.save(userId, otp);
      // await this.sendOTP(userId, mobile, otp);

      return {
        success: true,
        message: `OTP resent successfully. ${rateLimitResult.remaining} attempts remaining.`,
      };
    } catch (error) {
      console.error('Resend OTP error:', error);

      // Handle rate limit errors specifically
      if (error instanceof RateLimitError) {
        return {
          success: false,
          message: error.message,
        };
      }

      return {
        success: false,
        message: 'Failed to resend OTP',
      };
    }
  }
}
