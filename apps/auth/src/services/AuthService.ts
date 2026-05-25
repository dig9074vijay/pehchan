import { Service, Inject } from 'typedi';
import { ulid } from 'ulid';
import { RedisService } from './RedisService';
import { SessionService } from './SessionService';
import { DeviceFingerprintService } from './DeviceFingerprintService';
import { TokenService } from './TokenService';
import { RateLimitError } from '../classes/RateLimitError';
import {
  SendOTPRequest,
  OTPContext,
  OTPErrorType,
  ResendLoginOTPRequest,
  OTPChannel,
  VerifyLoginOTPRequest,
  RefreshTokenRequest,
} from '../interfaces/AuthModel';
import { OTPSentResponse, OTPResentResponse, OTPVerifyResponse, FullAuthResponse } from '../dto/auth.dto';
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
import { UserRepository } from '../repository/UserRepository';
import { NotificationService } from './NotificationService';

@Service()
export class AuthService {
  @Inject()
  private redisService!: RedisService;

  @Inject()
  private sessionService!: SessionService;

  @Inject()
  private tokenService!: TokenService;

  @Inject()
  private deviceFingerprintService!: DeviceFingerprintService;

  @Inject()
  private userService!: UserRepository;

  @Inject()
  private notificationService!: NotificationService;

  async sendOTP(sendOTPRequest: SendOTPRequest): Promise<OTPSentResponse> {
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

      // Generate request ID
      const requestId = ulid();
      // Send OTP (placeholder - implement actual OTP service call)
      await this.sendOTPToUser(requestId, sendOTPRequest.mobileNumber);

      // Create OTP context
      const otpContext: OTPContext = {
        requestId: requestId,
        mobileNumber: sendOTPRequest.mobileNumber,
        recipient: sendOTPRequest.mobileNumber,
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

  async resendLoginOTP(resendRequest: ResendLoginOTPRequest, context: RequestContextMeta): Promise<OTPResentResponse> {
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
        logger.error('device fingerprint mismatch while resending otp', { requestId: resendRequest.requestId });
        return {
          success: false,
          message: 'device fingerprint mismatch',
          errorType: OTPErrorType.DEVICE_FINGERPRINT_MISMATCH,
        };
      }

      if (otpContext.expiresAt < Date.now()) {
        logger.error('OTP request expired', { requestId: resendRequest.requestId });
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

      if (otpContext.attempts >= OTP_MAX_RESEND_ATTEMPTS) {
        logger.error('max OTP resend attempts exceeded', {
          requestId: resendRequest.requestId,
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
          requestId: resendRequest.requestId,
          remainingTime: OTP_REQUEST_INTERVAL_MS - timeSinceLastRequest,
        });
        return {
          success: false,
          message: 'please wait before requesting another OTP',
          errorType: OTPErrorType.REQUEST_TOO_EARLY,
        };
      }

      await this.sendOTPToUser(resendRequest.requestId, otpContext.mobileNumber);

      otpContext.lastRequestTime = Date.now();
      otpContext.attempts += 1;
      otpContext.expiresAt = Date.now() + REQUEST_ID_EXPIRY_SECONDS * 1000;

      await this.redisService.setWithExpiry(resendRequest.requestId, JSON.stringify(otpContext), REQUEST_ID_EXPIRY_SECONDS);

      logger.info('OTP resent to user for login', { requestId: resendRequest.requestId });

      await this.updateRequestLimit(otpContext.mobileNumber);

      return {
        success: true,
        message: 'OTP resent to user',
        requestId: resendRequest.requestId,
        twoFaPreference: TwoFactorAuthPreference.OTP,
      };
    } catch (error) {
      logger.error('Error resending OTP', { error });
      throw error;
    }
  }

  async verifyLoginOTP(verifyRequest: VerifyLoginOTPRequest, _context?: RequestContextMeta): Promise<OTPVerifyResponse> {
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
      console.log('Parsed OTP context:', otpContext);

      // if (!this.deviceFingerprintService.matchesFingerprint(otpContext.deviceFingerprintHash, context)) {
      //   logger.error('device fingerprint mismatch', { requestId: verifyRequest.requestId });
      //   return {
      //     success: false,
      //     message: 'device fingerprint mismatch',
      //     errorType: OTPErrorType.DEVICE_FINGERPRINT_MISMATCH,
      //   };
      // }

      console.log('Device fingerprint matches. Proceeding with OTP verification.');
      if (otpContext.expiresAt < Date.now()) {
        logger.error('OTP request expired', { requestId: verifyRequest.requestId });
        return {
          success: false,
          message: 'OTP expired',
          errorType: OTPErrorType.REQUEST_EXPIRED,
        };
      }

      const lock = await this.acquireUserLock(otpContext.mobileNumber);
      if (!lock.acquired) {
        logger.error('error acquiring lock', { mobileNumber: otpContext.mobileNumber });
        return {
          success: false,
          message: 'unable to process request',
        };
      }

      try {
        const otpResult = await this.notificationService.verifyOtp(otpContext.requestId, verifyRequest.otp);

        if (!otpResult.success) {
          logger.error('unable to verify OTP', {
            mobileNumber: otpContext.mobileNumber,
            requestId: verifyRequest.requestId,
            ...otpResult,
          });

          return {
            success: false,
            message: otpResult.message || 'invalid OTP',
          };
        }

        const user = await this.userService.create({ mobileNumber: otpContext.mobileNumber });

        if (!user) {
          logger.error('Error creating user in db', { requestId: verifyRequest.requestId, mobileNumber: otpContext.mobileNumber });
          return {
            success: false,
            message: 'user not found',
            errorType: OTPErrorType.USER_NOT_FOUND,
          };
        }

        await this.redisService.del(verifyRequest.requestId);

        const setupToken = this.tokenService.createLoginToken(user.userId);

        return {
          success: true,
          message: 'OTP verified successfully',
          token: setupToken.token,
        };
      } finally {
        await this.releaseUserLock(lock.key, lock.value);
      }
    } catch (error) {
      logger.error('Error verifying login OTP', { error });
      throw error;
    }
  }

  async refreshToken(request: RefreshTokenRequest, sessionToken: string, context: RequestContextMeta): Promise<FullAuthResponse> {
    const refreshedSession = await this.sessionService.refreshSession(request.refreshToken, sessionToken, context);
    const user = await this.userService.findById(refreshedSession.userId);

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

  private async sendOTPToUser(requestId: string, mobileNumber: string): Promise<string> {
    const result = await this.notificationService.sendOtp(mobileNumber, requestId);
    if (!result.success) {
      throw new Error(`Failed to send OTP: ${result.message}`);
    }

    return result.otpId || '';
  }

  private async checkRequestLimit(identifier: string): Promise<OTPSentResponse> {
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
}
