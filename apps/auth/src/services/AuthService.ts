import { Service, Inject } from 'typedi';
import { ulid } from 'ulid';
import { RedisService } from './RedisService';
import { UserService } from './UserService';
import { SessionService } from './SessionService';
import { DeviceFingerprintService } from './DeviceFingerprintService';
import { TokenService } from './TokenService';
import { RateLimitError } from '../classes/RateLimitError';
import {
  SendOTPRequest,
  OTPContext,
  OTPErrorType,
  SendOTPData,
  ResendLoginOTPRequest,
  OTPChannel,
  VerifyLoginOTPRequest,
  RefreshTokenRequest,
  CreateUserData,
  CreateUserErrorType,
  RefreshTokenData,
} from '../interfaces/AuthModel';
import {
  OTP_EXPIRY_SECONDS,
  OTP_LAST_REQUEST_PREFIX,
  OTP_MAX_RESEND_ATTEMPTS,
  OTP_RATE_LIMIT_PREFIX,
  OTP_RATE_LIMIT_THRESHOLD,
  OTP_RATE_LIMIT_WINDOW_SECONDS,
  OTP_REQUEST_INTERVAL_MS,
  REQUEST_ID_EXPIRY_SECONDS,
  USER_LOCK_PREFIX,
} from '../constants/AppConstants';
import { RequestContextMeta } from '../interfaces/SessionModel';
import { TwoFactorAuthPreference } from '../enum/AuthEnum';

@Service()
export class AuthService {
  @Inject()
  private redisService!: RedisService;

  @Inject()
  private userService!: UserService;

  @Inject()
  private sessionService!: SessionService;

  @Inject()
  private tokenService!: TokenService;

  @Inject()
  private deviceFingerprintService!: DeviceFingerprintService;

  async sendOTP(sendOTPRequest: SendOTPRequest): Promise<SendOTPData> {
    const logger = console;

    try {
      // Check request rate limit
      const rateLimitKey = `${OTP_RATE_LIMIT_PREFIX}:${sendOTPRequest.mobileNumber}`;
      const attemptCount = await this.redisService.get(rateLimitKey);

      if (attemptCount && parseInt(attemptCount) >= OTP_RATE_LIMIT_THRESHOLD) {
        logger.error('Rate limit exceeded', { mobileNumber: sendOTPRequest.mobileNumber });
        throw new RateLimitError('OTP rate limit exceeded', Date.now() + OTP_EXPIRY_SECONDS * 1000, parseInt(attemptCount));
      }

      // Check if request is too early (minimum interval)
      const lastRequestKey = `${OTP_LAST_REQUEST_PREFIX}:${sendOTPRequest.mobileNumber}`;
      const lastRequestTime = await this.redisService.get(lastRequestKey);

      if (lastRequestTime) {
        const timeSinceLastRequest = Date.now() - parseInt(lastRequestTime);
        if (timeSinceLastRequest < OTP_REQUEST_INTERVAL_MS) {
          // 30 seconds minimum
          logger.error('Request too early', { mobileNumber: sendOTPRequest.mobileNumber, timeSinceLastRequest });
          return {
            success: false,
            message: 'otp request too early',
            errorType: OTPErrorType.REQUEST_TOO_EARLY,
          };
        }
      }

      // Fetch user by mobile number
      const user = await this.userService.getUserByMobileNumber(sendOTPRequest.mobileNumber);

      if (!user) {
        return {
          success: false,
          message: 'user not found',
          errorType: OTPErrorType.USER_NOT_FOUND,
        };
      }

      // Check if user is blocked
      if (user.blocked) {
        logger.error('User is blocked', { userId: user.userId });
        return {
          success: false,
          message: 'user account blocked',
          errorType: OTPErrorType.USER_BLOCKED,
        };
      }

      // Check if password reset is required
      if (user.resetPassword) {
        logger.error('User password reset required', { userId: user.userId });
        return {
          success: false,
          message: 'password reset required',
          errorType: OTPErrorType.PASSWORD_RESET_REQUIRED,
        };
      }

      // Send OTP (placeholder - implement actual OTP service call)
      const otp = await this.sendOTPToUser(user.mobileNumber);

      // Generate request ID
      const requestId = ulid();

      // Create OTP context
      const otpContext: OTPContext = {
        requestId: requestId,
        userID: user.userId,
        email: user.email,
        mobileNumber: user.mobileNumber,
        otp: otp,
        recipient: user.mobileNumber,
        otpChannel: OTPChannel.SMS,
        otpValidated: false,
        lastRequestTime: Date.now(),
        expiresAt: Date.now() + REQUEST_ID_EXPIRY_SECONDS * 1000,
        attempts: 1,
        device: {
          deviceID: sendOTPRequest.deviceID,
          deviceType: sendOTPRequest.deviceType,
          deviceModel: sendOTPRequest.deviceModel,
          osVersion: sendOTPRequest.osVersion,
          appVersion: sendOTPRequest.appVersion,
        },
        deviceFingerprintHash: this.deviceFingerprintService.hashDeviceFingerprint({
          deviceID: sendOTPRequest.deviceID,
          deviceType: sendOTPRequest.deviceType,
          deviceModel: sendOTPRequest.deviceModel,
          osVersion: sendOTPRequest.osVersion,
          appVersion: sendOTPRequest.appVersion,
        }),
      };

      // Store context in cache
      await this.redisService.setJsonWithExpiry(requestId, otpContext, REQUEST_ID_EXPIRY_SECONDS);

      logger.info('OTP sent to user for login', { requestId: requestId });

      // Update rate limit counters
      await this.redisService.setWithExpiry(rateLimitKey, String(parseInt(attemptCount || '0') + 1), OTP_RATE_LIMIT_WINDOW_SECONDS);
      await this.redisService.setWithExpiry(lastRequestKey, String(Date.now()), OTP_RATE_LIMIT_WINDOW_SECONDS);

      return {
        success: true,
        message: 'OTP sent to user',
        requestId,
        mobileNumber: user.mobileNumber,
      };
    } catch (error) {
      logger.error('Error sending OTP', { error });

      if (error instanceof RateLimitError) {
        return {
          success: false,
          message: error.message,
          errorType: OTPErrorType.RATE_LIMIT_EXCEEDED,
        };
      }

      throw error;
    }
  }

  async resendLoginOTP(resendRequest: ResendLoginOTPRequest, context: RequestContextMeta): Promise<SendOTPData> {
    const logger = console;

    try {
      const cachedContext = await this.redisService.get(resendRequest.requestId);

      if (!cachedContext) {
        logger.error('Invalid or expired request ID');
        return {
          success: false,
          message: 'invalid or expired request',
          errorType: OTPErrorType.INVALID_OR_EXPIRED_REQUEST,
        };
      }

      const otpContext = JSON.parse(cachedContext) as OTPContext;

      if (!this.deviceFingerprintService.matchesFingerprint(otpContext.deviceFingerprintHash, context)) {
        logger.error('device fingerprint mismatch while resending otp', { requestId: resendRequest.requestId, userId: otpContext.userID });
        return {
          success: false,
          message: 'device fingerprint mismatch',
          errorType: OTPErrorType.DEVICE_FINGERPRINT_MISMATCH,
        };
      }

      if (otpContext.expiresAt < Date.now()) {
        logger.error('OTP request expired', { userId: otpContext.userID });
        return {
          success: false,
          message: 'request expired',
          errorType: OTPErrorType.REQUEST_EXPIRED,
        };
      }

      const requestLimitResult = await this.checkRequestLimit(otpContext.mobileNumber);
      if (!requestLimitResult.success) {
        return requestLimitResult;
      }

      const lock = await this.acquireUserLock(otpContext.userID);
      if (!lock.acquired) {
        logger.error('error acquiring lock', { userId: otpContext.userID });
        return {
          success: false,
          message: 'unable to process request',
        };
      }

      try {
        const user = await this.userService.getUserById(otpContext.userID);

        if (!user) {
          logger.error('error fetching user from db', { userId: otpContext.userID });
          return {
            success: false,
            message: 'user not found',
            errorType: OTPErrorType.USER_NOT_FOUND,
          };
        }

        if (user.blocked) {
          logger.error('User is blocked', { userId: otpContext.userID });
          return {
            success: false,
            message: 'user account blocked',
            errorType: OTPErrorType.USER_BLOCKED,
          };
        }

        if (user.resetPassword) {
          logger.error('User password reset required', { userId: otpContext.userID });
          return {
            success: false,
            message: 'password reset required',
            errorType: OTPErrorType.PASSWORD_RESET_REQUIRED,
          };
        }

        if (otpContext.attempts >= OTP_MAX_RESEND_ATTEMPTS) {
          logger.error('max OTP resend attempts exceeded', {
            userId: otpContext.userID,
            attempts: otpContext.attempts,
          });
          return {
            success: false,
            message: 'maximum OTP resend attempts exceeded',
            errorType: OTPErrorType.MAX_RESEND_ATTEMPTS_EXCEEDED,
          };
        }

        const timeSinceLastRequest = Date.now() - otpContext.lastRequestTime;
        if (timeSinceLastRequest < OTP_REQUEST_INTERVAL_MS) {
          logger.error('resend request too early', {
            userId: otpContext.userID,
            remainingTime: OTP_REQUEST_INTERVAL_MS - timeSinceLastRequest,
          });
          return {
            success: false,
            message: 'please wait before requesting another OTP',
            errorType: OTPErrorType.REQUEST_TOO_EARLY,
          };
        }

        const otp = await this.sendOTPToUser(otpContext.mobileNumber);

        otpContext.otp = otp;
        otpContext.lastRequestTime = Date.now();
        otpContext.attempts += 1;
        otpContext.expiresAt = Date.now() + REQUEST_ID_EXPIRY_SECONDS * 1000;

        await this.redisService.setWithExpiry(resendRequest.requestId, JSON.stringify(otpContext), REQUEST_ID_EXPIRY_SECONDS);

        logger.info('OTP resent to user for login', { requestId: otp });

        await this.updateRequestLimit(otpContext.mobileNumber);

        return {
          success: true,
          message: 'OTP resent to user',
          requestId: resendRequest.requestId,
          twoFaPreference: TwoFactorAuthPreference.OTP,
          user: {
            userId: user.userId,
          },
        };
      } finally {
        await this.releaseUserLock(lock.key, lock.value);
      }
    } catch (error) {
      logger.error('Error resending OTP', { error });
      throw error;
    }
  }

  async verifyLoginOTP(verifyRequest: VerifyLoginOTPRequest, context: RequestContextMeta): Promise<SendOTPData> {
    const logger = console;

    try {
      const cachedContext = await this.redisService.get(verifyRequest.requestId);

      if (!cachedContext) {
        logger.error('Invalid or missing request ID', { requestId: verifyRequest.requestId });
        return {
          success: false,
          message: 'invalid request',
          errorType: OTPErrorType.INVALID_OR_EXPIRED_REQUEST,
        };
      }

      const otpContext = JSON.parse(cachedContext) as OTPContext;

      if (!this.deviceFingerprintService.matchesFingerprint(otpContext.deviceFingerprintHash, context)) {
        logger.error('device fingerprint mismatch', { requestId: verifyRequest.requestId, userId: otpContext.userID });
        return {
          success: false,
          message: 'device fingerprint mismatch',
          errorType: OTPErrorType.DEVICE_FINGERPRINT_MISMATCH,
        };
      }

      if (otpContext.expiresAt < Date.now()) {
        logger.error('OTP request expired', { userId: otpContext.userID });
        return {
          success: false,
          message: 'OTP expired',
          errorType: OTPErrorType.REQUEST_EXPIRED,
        };
      }

      const lock = await this.acquireUserLock(otpContext.userID);
      if (!lock.acquired) {
        logger.error('error acquiring lock', { userId: otpContext.userID });
        return {
          success: false,
          message: 'unable to process request',
        };
      }

      try {
        const otpIsValid = this.checkOTP(otpContext, verifyRequest.otp);

        if (!otpIsValid) {
          logger.error('unable to verify OTP', {
            userId: otpContext.userID,
            requestId: verifyRequest.requestId,
          });

          return {
            success: false,
            message: 'invalid otp',
          };
        }

        const user = await this.userService.getUserById(otpContext.userID);

        if (!user) {
          logger.error('error fetching user from db', { userId: otpContext.userID });
          return {
            success: false,
            message: 'user not found',
            errorType: OTPErrorType.USER_NOT_FOUND,
          };
        }

        if (user.blocked) {
          logger.error('user is blocked', { userId: otpContext.userID });
          return {
            success: false,
            message: 'user account blocked',
            errorType: OTPErrorType.USER_BLOCKED,
            isBlocked: true,
          };
        }

        if (user.resetPassword) {
          logger.error('user password reset required', { userId: otpContext.userID });
          return {
            success: false,
            message: 'password reset required',
            errorType: OTPErrorType.PASSWORD_RESET_REQUIRED,
            resetRequired: true,
          };
        }

        await this.redisService.del(verifyRequest.requestId);

        const setupToken = this.tokenService.createMPINSetupToken(user.userId, context.deviceFingerprintHash);

        return {
          success: true,
          message: 'OTP verified successfully; MPIN setup required',
          requestId: verifyRequest.requestId,
          twoFaPreference: TwoFactorAuthPreference.MPIN,
          user: {
            userId: user.userId,
          },
          setupToken: setupToken.token,
          setupExpiresIn: setupToken.expiresIn,
        };
      } finally {
        await this.releaseUserLock(lock.key, lock.value);
      }
    } catch (error) {
      logger.error('Error verifying login OTP', { error });
      throw error;
    }
  }

  async refreshToken(request: RefreshTokenRequest, sessionToken: string, context: RequestContextMeta): Promise<RefreshTokenData> {
    const refreshedSession = await this.sessionService.refreshSession(request.refreshToken, sessionToken, context);
    const user = await this.userService.getUserById(refreshedSession.userId);

    return {
      success: true,
      message: 'token refreshed successfully',
      authToken: refreshedSession.authToken,
      refreshToken: refreshedSession.refreshToken,
      sessionToken: refreshedSession.sessionToken,
      sessionId: refreshedSession.sessionId,
      tokenType: refreshedSession.tokenType,
      expiresIn: refreshedSession.expiresIn,
      refreshExpiresIn: refreshedSession.refreshExpiresIn,
      user: user
        ? {
            userId: user.userId,
          }
        : undefined,
    };
  }

  async logout(sessionId: string): Promise<void> {
    await this.sessionService.revokeSession(sessionId, 'logout');
  }

  private async sendOTPToUser(_mobileNumber: string): Promise<string> {
    // TODO: Implement actual OTP service call
    // This is a placeholder that returns a reference ID
    return ulid();
  }

  private async checkRequestLimit(identifier: string): Promise<SendOTPData> {
    const rateLimitKey = `${OTP_RATE_LIMIT_PREFIX}:${identifier}`;
    const lastRequestKey = `${OTP_LAST_REQUEST_PREFIX}:${identifier}`;
    const attemptCount = await this.redisService.get(rateLimitKey);

    if (attemptCount && parseInt(attemptCount) >= OTP_RATE_LIMIT_THRESHOLD) {
      return {
        success: false,
        message: 'otp rate limit exceeded',
        errorType: OTPErrorType.RATE_LIMIT_EXCEEDED,
      };
    }

    const lastRequestTime = await this.redisService.get(lastRequestKey);
    if (lastRequestTime) {
      const timeSinceLastRequest = Date.now() - parseInt(lastRequestTime);
      if (timeSinceLastRequest < OTP_REQUEST_INTERVAL_MS) {
        return {
          success: false,
          message: 'otp request too early',
          errorType: OTPErrorType.REQUEST_TOO_EARLY,
        };
      }
    }

    return {
      success: true,
      message: 'request limit ok',
    };
  }

  private async updateRequestLimit(identifier: string): Promise<void> {
    const rateLimitKey = `${OTP_RATE_LIMIT_PREFIX}:${identifier}`;
    const lastRequestKey = `${OTP_LAST_REQUEST_PREFIX}:${identifier}`;
    const attemptCount = await this.redisService.get(rateLimitKey);

    await this.redisService.setWithExpiry(rateLimitKey, String(parseInt(attemptCount || '0') + 1), OTP_RATE_LIMIT_WINDOW_SECONDS);
    await this.redisService.setWithExpiry(lastRequestKey, String(Date.now()), OTP_RATE_LIMIT_WINDOW_SECONDS);
  }

  private checkOTP(otpContext: OTPContext, otp: string): boolean {
    return otpContext.otp === otp;
  }

  private async acquireUserLock(userId: string): Promise<{ acquired: boolean; key: string; value: string }> {
    const key = `${USER_LOCK_PREFIX}:${userId}`;
    const value = ulid();
    const result = await this.redisService.getRawClient().set(key, value, 'PX', 5000, 'NX');

    return {
      acquired: result === 'OK',
      key,
      value,
    };
  }

  private async releaseUserLock(key: string, value: string): Promise<void> {
    const currentValue = await this.redisService.get(key);
    if (currentValue === value) {
      await this.redisService.del(key);
    }
  }

  async createUser(mobileNumber: string, email?: string): Promise<CreateUserData> {
    const logger = console;

    try {
      // Check if user with this mobile number already exists
      const existingUser = await this.userService.getUserByMobileNumber(mobileNumber);
      if (existingUser) {
        logger.error('User with this mobile number already exists', { mobileNumber });
        return {
          success: false,
          message: 'user with this mobile number already exists',
          errorType: CreateUserErrorType.USER_ALREADY_EXISTS,
        };
      }

      // Create new user
      const user = await this.userService.createUser(mobileNumber, email);

      logger.info('User created successfully', { userId: user.userId, mobileNumber });

      return {
        success: true,
        message: 'user created successfully',
        user: {
          userId: user.userId,
          mobileNumber: user.mobileNumber,
          email: user.email,
        },
      };
    } catch (error) {
      logger.error('Error creating user', { error });
      return {
        success: false,
        message: 'error creating user',
        errorType: CreateUserErrorType.ERROR_CREATING_USER,
      };
    }
  }
}
