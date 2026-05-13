import crypto from 'crypto';
import { Inject, Service } from 'typedi';
import { AuthChallenge, AuthChallengeStatus } from '../entity/AuthChallenge';
import { AuditEventStatus } from '../entity/AuditLog';
import { User } from '../entity/User';
import { UserDevice } from '../entity/UserDevice';
import { LocalAuthMethod, UserDeviceStatus } from '../enum/AuthEnum';
import { MPINAuthData, TwoFaErrorType, TwoFaChallengeRequest, TwoFaVerifyRequest } from '../interfaces/AuthModel';
import { RequestContextMeta } from '../interfaces/SessionModel';
import { MPIN_CHALLENGE_EXPIRY_SECONDS, MPIN_LOCK_SECONDS, MPIN_MAX_FAILED_ATTEMPTS } from '../constants/AppConstants';
import { AuthChallengeRepository } from '../repository/AuthChallengeRepository';
import { UserDeviceRepository } from '../repository/UserDeviceRepository';
import { AuditLogService } from './AuditLogService';
import { CryptoSignatureService } from './CryptoSignatureService';
import { UserService } from './UserService';

interface CreateDeviceChallengeInput {
  request: TwoFaChallengeRequest;
  context: RequestContextMeta;
  authMethod: LocalAuthMethod;
  requireBiometricEnabled: boolean;
  auditFailureEvent: string;
}

interface VerifyDeviceChallengeInput {
  request: TwoFaVerifyRequest;
  context: RequestContextMeta;
  authMethod: LocalAuthMethod;
  requireBiometricEnabled: boolean;
  auditFailureEvent: string;
}

export type VerifiedDeviceChallenge =
  | {
      success: true;
      user: User;
      device: UserDevice;
      challenge: AuthChallenge;
    }
  | {
      success: false;
      response: MPINAuthData;
    };

@Service()
export class DeviceAuthChallengeService {
  @Inject()
  private userService!: UserService;

  @Inject()
  private userDeviceRepository!: UserDeviceRepository;

  @Inject()
  private authChallengeRepository!: AuthChallengeRepository;

  @Inject()
  private cryptoSignatureService!: CryptoSignatureService;

  @Inject()
  private auditLogService!: AuditLogService;

  async createChallenge(input: CreateDeviceChallengeInput): Promise<MPINAuthData> {
    const { request, context, authMethod, requireBiometricEnabled, auditFailureEvent } = input;
    const user = await this.userService.getUserByMobileNumber(request.mobileNumber);
    if (!user) {
      return {
        success: false,
        message: 'user not found',
        errorType: TwoFaErrorType.USER_NOT_FOUND,
      };
    }

    const userCheck = this.validateUserCanUseDeviceAuth(user);
    if (!userCheck.success) {
      return userCheck;
    }

    const deviceValidation = await this.validateDeviceForChallenge({
      userId: user.userId,
      deviceId: request.deviceId,
      publicKeyId: request.publicKeyId,
      context,
      requireBiometricEnabled,
      auditFailureEvent,
    });

    if (!deviceValidation.success) {
      return deviceValidation.response;
    }

    const device = deviceValidation.device;
    const nonce = crypto.randomBytes(32).toString('base64url');
    const challenge = await this.authChallengeRepository.create({
      userId: user.userId,
      deviceId: request.deviceId,
      publicKeyId: request.publicKeyId,
      nonce,
      authMethod,
      status: AuthChallengeStatus.PENDING,
      expiresAt: new Date(Date.now() + MPIN_CHALLENGE_EXPIRY_SECONDS * 1000),
      usedAt: null,
      failureReason: null,
    });

    return {
      success: true,
      message: `${authMethod} challenge created`,
      challengeId: challenge.id,
      nonce,
      expiresIn: MPIN_CHALLENGE_EXPIRY_SECONDS,
      authMethod,
      biometricEnabled: device.biometricEnabled,
    };
  }

  async verifyChallenge(input: VerifyDeviceChallengeInput): Promise<VerifiedDeviceChallenge> {
    const { request, context, authMethod, requireBiometricEnabled, auditFailureEvent } = input;
    const challenge = await this.authChallengeRepository.findById(request.challengeId);
    if (!challenge || challenge.status !== AuthChallengeStatus.PENDING) {
      return this.failedResponse('invalid or expired challenge', TwoFaErrorType.INVALID_OR_EXPIRED_CHALLENGE);
    }

    if (challenge.authMethod !== authMethod) {
      await this.markChallengeFailed(challenge, 'auth method mismatch');
      return this.failedResponse('invalid or expired challenge', TwoFaErrorType.INVALID_OR_EXPIRED_CHALLENGE);
    }

    const deviceValidation = await this.validateDeviceForVerify({
      challenge,
      deviceId: request.deviceId,
      publicKeyId: request.publicKeyId,
      context,
      requireBiometricEnabled,
      auditFailureEvent,
    });

    if (!deviceValidation.success) {
      return {
        success: false,
        response: deviceValidation.response,
      };
    }

    const { device } = deviceValidation;

    let signatureValid = false;
    try {
      signatureValid = this.cryptoSignatureService.verifySignature({
        algorithm: device.keyAlgorithm,
        publicKeyPem: device.publicKeyPem,
        nonce: challenge.nonce,
        signature: request.signature,
      });
    } catch (error) {
      console.error('Error verifying signature:', error);
      signatureValid = false;
    }

    if (!signatureValid) {
      await this.markChallengeFailed(challenge, 'invalid signature');
      return {
        success: false,
        response: await this.recordInvalidSignature(device, context, auditFailureEvent),
      };
    }

    const user = await this.userService.getUserById(challenge.userId);
    if (!user) {
      await this.markChallengeFailed(challenge, 'user not found');
      return this.failedResponse('user not found', TwoFaErrorType.USER_NOT_FOUND);
    }

    const userCheck = this.validateUserCanUseDeviceAuth(user);
    if (!userCheck.success) {
      await this.markChallengeFailed(challenge, userCheck.message);
      return {
        success: false,
        response: userCheck,
      };
    }

    const consumed = await this.authChallengeRepository.consumePendingChallenge(challenge.id);
    if (!consumed) {
      return this.failedResponse('invalid or expired challenge', TwoFaErrorType.INVALID_OR_EXPIRED_CHALLENGE);
    }

    device.failedAttempts = 0;
    device.lockedUntil = null;
    device.lastUsedAt = new Date();
    await this.userDeviceRepository.save(device);

    return {
      success: true,
      user,
      device,
      challenge,
    };
  }

  private async validateDeviceForChallenge(input: {
    userId: string;
    deviceId: string;
    publicKeyId: string;
    context: RequestContextMeta;
    requireBiometricEnabled: boolean;
    auditFailureEvent: string;
  }): Promise<{ success: true; device: UserDevice } | { success: false; response: MPINAuthData }> {
    const { userId, deviceId, publicKeyId, context, requireBiometricEnabled, auditFailureEvent } = input;

    if (deviceId !== context.deviceID) {
      return {
        success: false,
        response: await this.failAuth(userId, deviceId, publicKeyId, context, 'device fingerprint mismatch', auditFailureEvent),
      };
    }

    const device = await this.userDeviceRepository.findById(publicKeyId);
    if (!device || device.status === UserDeviceStatus.REVOKED || device.userId !== userId || device.deviceId !== deviceId) {
      return {
        success: false,
        response: await this.failAuth(userId, deviceId, publicKeyId, context, 'device not registered', auditFailureEvent),
      };
    }

    const readiness = await this.ensureDeviceReady(device, context, requireBiometricEnabled, auditFailureEvent);
    if (!readiness.success) {
      return readiness;
    }

    return {
      success: true,
      device,
    };
  }

  private async validateDeviceForVerify(input: {
    challenge: AuthChallenge;
    deviceId: string;
    publicKeyId: string;
    context: RequestContextMeta;
    requireBiometricEnabled: boolean;
    auditFailureEvent: string;
  }): Promise<{ success: true; device: UserDevice } | { success: false; response: MPINAuthData }> {
    const { challenge, deviceId, publicKeyId, context, requireBiometricEnabled, auditFailureEvent } = input;
    const device = await this.userDeviceRepository.findById(publicKeyId);

    if (
      !device ||
      device.status === UserDeviceStatus.REVOKED ||
      device.id !== challenge.publicKeyId ||
      device.deviceId !== deviceId ||
      device.userId !== challenge.userId
    ) {
      await this.markChallengeFailed(challenge, 'device not registered');
      return {
        success: false,
        response: await this.failAuth(challenge.userId, deviceId, publicKeyId, context, 'device not registered', auditFailureEvent),
      };
    }

    if (challenge.expiresAt.getTime() <= Date.now()) {
      await this.markChallengeExpired(challenge);
      return {
        success: false,
        response: await this.failAuth(challenge.userId, deviceId, publicKeyId, context, 'challenge expired', auditFailureEvent),
      };
    }

    if (deviceId !== context.deviceID || !this.deviceFingerprintMatches(device, context)) {
      await this.markChallengeFailed(challenge, 'device fingerprint mismatch');
      return {
        success: false,
        response: await this.failAuth(challenge.userId, deviceId, publicKeyId, context, 'device fingerprint mismatch', auditFailureEvent),
      };
    }

    const readiness = await this.ensureDeviceReady(device, context, requireBiometricEnabled, auditFailureEvent);
    if (!readiness.success) {
      if (readiness.response.errorType !== TwoFaErrorType.DEVICE_LOCKED) {
        await this.markChallengeFailed(challenge, readiness.response.message);
      }
      return readiness;
    }

    return {
      success: true,
      device,
    };
  }

  private async ensureDeviceReady(
    device: UserDevice,
    context: RequestContextMeta,
    requireBiometricEnabled: boolean,
    auditFailureEvent: string
  ): Promise<{ success: true } | { success: false; response: MPINAuthData }> {
    this.clearExpiredDeviceLock(device);

    if (!this.deviceFingerprintMatches(device, context)) {
      return {
        success: false,
        response: await this.failAuth(device.userId, device.deviceId, device.id, context, 'device fingerprint mismatch', auditFailureEvent),
      };
    }

    if (this.isDeviceLocked(device)) {
      await this.auditLogService.record({
        userId: device.userId,
        event: auditFailureEvent,
        status: AuditEventStatus.FAILURE,
        deviceId: device.deviceId,
        publicKeyId: device.id,
        context,
        metadata: {
          reason: 'device locked',
        },
      });

      return {
        success: false,
        response: {
          success: false,
          message: 'device is temporarily locked',
          errorType: TwoFaErrorType.DEVICE_LOCKED,
          lockedUntil: device.lockedUntil?.getTime(),
        },
      };
    }

    if (requireBiometricEnabled && !device.biometricEnabled) {
      return {
        success: false,
        response: {
          success: false,
          message: 'biometric is not enabled for this device',
          errorType: TwoFaErrorType.BIOMETRIC_NOT_ENABLED,
          biometricEnabled: false,
        },
      };
    }

    await this.userDeviceRepository.save(device);
    return {
      success: true,
    };
  }

  private validateUserCanUseDeviceAuth(user: { blocked: boolean; resetPassword: boolean }): MPINAuthData {
    if (user.blocked) {
      return {
        success: false,
        message: 'user account blocked',
        errorType: TwoFaErrorType.USER_BLOCKED,
      };
    }

    if (user.resetPassword) {
      return {
        success: false,
        message: 'password reset required',
        errorType: TwoFaErrorType.PASSWORD_RESET_REQUIRED,
      };
    }

    return {
      success: true,
      message: 'user can use device auth',
    };
  }

  private deviceFingerprintMatches(device: UserDevice, context: RequestContextMeta): boolean {
    return crypto.timingSafeEqual(Buffer.from(device.deviceFingerprintHash), Buffer.from(context.deviceFingerprintHash));
  }

  private isDeviceLocked(device: UserDevice): boolean {
    return Boolean(device.lockedUntil && device.lockedUntil.getTime() > Date.now());
  }

  private clearExpiredDeviceLock(device: UserDevice): void {
    if (device.lockedUntil && device.lockedUntil.getTime() <= Date.now()) {
      device.lockedUntil = null;
      device.failedAttempts = 0;
      if (device.status === UserDeviceStatus.LOCKED) {
        device.status = UserDeviceStatus.ACTIVE;
      }
    }
  }

  private async recordInvalidSignature(device: UserDevice, context: RequestContextMeta, auditFailureEvent: string): Promise<MPINAuthData> {
    device.failedAttempts = (device.failedAttempts ?? 0) + 1;

    if (device.failedAttempts >= MPIN_MAX_FAILED_ATTEMPTS) {
      device.status = UserDeviceStatus.LOCKED;
      device.lockedUntil = new Date(Date.now() + MPIN_LOCK_SECONDS * 1000);
    }

    await this.userDeviceRepository.save(device);

    await this.auditLogService.record({
      userId: device.userId,
      event: auditFailureEvent,
      status: AuditEventStatus.FAILURE,
      deviceId: device.deviceId,
      publicKeyId: device.id,
      context,
      metadata: {
        reason: 'invalid signature',
        failedAttempts: device.failedAttempts,
      },
    });

    if (device.lockedUntil && device.lockedUntil.getTime() > Date.now()) {
      return {
        success: false,
        message: 'device is temporarily locked',
        errorType: TwoFaErrorType.DEVICE_LOCKED,
        lockedUntil: device.lockedUntil.getTime(),
      };
    }

    return {
      success: false,
      message: 'invalid signature',
      errorType: TwoFaErrorType.INVALID_SIGNATURE,
      remainingAttempts: Math.max(MPIN_MAX_FAILED_ATTEMPTS - device.failedAttempts, 0),
    };
  }

  private async failAuth(
    userId: string,
    deviceId: string,
    publicKeyId: string,
    context: RequestContextMeta,
    reason: string,
    auditFailureEvent: string
  ): Promise<MPINAuthData> {
    await this.auditLogService.record({
      userId,
      event: auditFailureEvent,
      status: AuditEventStatus.FAILURE,
      deviceId,
      publicKeyId,
      context,
      metadata: {
        reason,
      },
    });

    return {
      success: false,
      message: reason,
      errorType:
        reason === 'device fingerprint mismatch' ? TwoFaErrorType.DEVICE_FINGERPRINT_MISMATCH : TwoFaErrorType.DEVICE_NOT_REGISTERED,
    };
  }

  private failedResponse(message: string, errorType: TwoFaErrorType): VerifiedDeviceChallenge {
    return {
      success: false,
      response: {
        success: false,
        message,
        errorType,
      },
    };
  }

  private async markChallengeExpired(challenge: AuthChallenge): Promise<void> {
    challenge.status = AuthChallengeStatus.EXPIRED;
    challenge.failureReason = 'challenge expired';
    await this.authChallengeRepository.save(challenge);
  }

  private async markChallengeFailed(challenge: AuthChallenge, reason: string): Promise<void> {
    challenge.status = AuthChallengeStatus.FAILED;
    challenge.failureReason = reason;
    await this.authChallengeRepository.save(challenge);
  }
}
