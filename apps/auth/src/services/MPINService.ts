import { Inject, Service } from 'typedi';
import { AuditEventStatus } from '../entity/AuditLog';
import { DeviceKeyAlgorithm, LocalAuthMethod, UserDeviceStatus } from '../enum/AuthEnum';
import {
  MPINAuthData,
  RegisterMPINDeviceRequest,
  ResetMPINDeviceRequest,
  RevokeMPINDeviceRequest,
  TwoFaChallengeRequest,
  TwoFaErrorType,
  TwoFaVerifyRequest,
} from '../interfaces/AuthModel';
import { RequestContextMeta } from '../interfaces/SessionModel';
import { UserDeviceRepository } from '../repository/UserDeviceRepository';
import { AuditLogService } from './AuditLogService';
import { CryptoSignatureService } from './CryptoSignatureService';
import { DeviceAuthChallengeService } from './DeviceAuthChallengeService';
import { SessionService } from './SessionService';
import { TokenService } from './TokenService';
import { UserService } from './UserService';

@Service()
export class MPINService {
  @Inject()
  private userService!: UserService;

  @Inject()
  private userDeviceRepository!: UserDeviceRepository;

  @Inject()
  private cryptoSignatureService!: CryptoSignatureService;

  @Inject()
  private deviceAuthChallengeService!: DeviceAuthChallengeService;

  @Inject()
  private sessionService!: SessionService;

  @Inject()
  private tokenService!: TokenService;

  @Inject()
  private auditLogService!: AuditLogService;

  async registerDevice(userId: string, request: RegisterMPINDeviceRequest, context: RequestContextMeta): Promise<MPINAuthData> {
    const user = await this.userService.getUserById(userId);
    if (!user) {
      return {
        success: false,
        message: 'user not found',
        errorType: TwoFaErrorType.USER_NOT_FOUND,
      };
    }

    const userCheck = this.validateUserCanUseMPIN(user);
    if (!userCheck.success) {
      return userCheck;
    }

    const keyAlgorithm = request.keyAlgorithm ?? DeviceKeyAlgorithm.ED25519;
    try {
      this.cryptoSignatureService.validatePublicKey(request.publicKey, keyAlgorithm);
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'invalid public key',
        errorType: TwoFaErrorType.INVALID_PUBLIC_KEY,
      };
    }

    const existingDevice = await this.userDeviceRepository.findActiveForUserDevice(user.userId, context.deviceID);
    if (existingDevice) {
      existingDevice.status = UserDeviceStatus.REVOKED;
      existingDevice.revokedAt = new Date();
      existingDevice.revokeReason = 'mpin_key_rotated';
      await this.userDeviceRepository.save(existingDevice);
    }

    const device = await this.userDeviceRepository.create({
      userId: user.userId,
      deviceId: context.deviceID,
      deviceType: context.deviceType,
      keyAlgorithm,
      publicKeyPem: request.publicKey,
      deviceFingerprintHash: context.deviceFingerprintHash,
      status: UserDeviceStatus.ACTIVE,
      failedAttempts: 0,
      lockedUntil: null,
      lastUsedAt: null,
      biometricEnabled: false,
      biometricEnabledAt: null,
      revokedAt: null,
      revokeReason: null,
    });

    await this.auditLogService.record({
      userId: user.userId,
      event: 'mpin_device_registered',
      status: AuditEventStatus.SUCCESS,
      deviceId: device.deviceId,
      publicKeyId: device.id,
      context,
      metadata: {
        keyAlgorithm,
      },
    });

    return {
      success: true,
      message: 'mpin device registered successfully',
      publicKeyId: device.id,
      user: {
        userId: user.userId,
      },
    };
  }

  async createChallenge(request: TwoFaChallengeRequest, context: RequestContextMeta): Promise<MPINAuthData> {
    return await this.deviceAuthChallengeService.createChallenge({
      request,
      context,
      authMethod: LocalAuthMethod.MPIN,
      requireBiometricEnabled: false,
      auditFailureEvent: 'mpin_challenge_failure',
    });
  }

  async verifyChallenge(request: TwoFaVerifyRequest, context: RequestContextMeta): Promise<MPINAuthData> {
    const verified = await this.deviceAuthChallengeService.verifyChallenge({
      request,
      context,
      authMethod: LocalAuthMethod.MPIN,
      requireBiometricEnabled: false,
      auditFailureEvent: 'mpin_login_failure',
    });

    if (!verified.success) {
      return verified.response;
    }

    if (!verified.device.biometricEnabled) {
      const setupToken = this.tokenService.createMPINSetupToken(verified.user.userId, context.deviceFingerprintHash);
      await this.auditLogService.record({
        userId: verified.user.userId,
        event: 'mpin_login_biometric_required',
        status: AuditEventStatus.SUCCESS,
        deviceId: verified.device.deviceId,
        publicKeyId: verified.device.id,
        context,
      });

      return {
        success: true,
        message: 'mpin verified; biometric setup required',
        biometricRequired: true,
        biometricEnabled: false,
        biometricSetupToken: setupToken.token,
        biometricSetupExpiresIn: setupToken.expiresIn,
        user: {
          userId: verified.user.userId,
        },
      };
    }

    const session = await this.sessionService.createSession({
      userId: verified.user.userId,
      context,
    });

    await this.auditLogService.record({
      userId: verified.user.userId,
      event: 'mpin_login_success',
      status: AuditEventStatus.SUCCESS,
      deviceId: verified.device.deviceId,
      publicKeyId: verified.device.id,
      context,
    });

    return {
      success: true,
      message: 'mpin verified successfully',
      authMethod: LocalAuthMethod.MPIN,
      biometricEnabled: verified.device.biometricEnabled,
      authToken: session.authToken,
      refreshToken: session.refreshToken,
      sessionToken: session.sessionToken,
      sessionId: session.sessionId,
      tokenType: session.tokenType,
      expiresIn: session.expiresIn,
      refreshExpiresIn: session.refreshExpiresIn,
      user: {
        userId: verified.user.userId,
      },
    };
  }

  async resetDevice(userId: string, request: ResetMPINDeviceRequest, context: RequestContextMeta): Promise<MPINAuthData> {
    await this.revokeActiveDeviceForUser(userId, context.deviceID, 'mpin_reset');
    return await this.registerDevice(userId, request, context);
  }

  async revokeDevice(
    userId: string,
    sessionId: string,
    request: RevokeMPINDeviceRequest,
    context: RequestContextMeta
  ): Promise<MPINAuthData> {
    const devices = await this.userDeviceRepository.findActiveByUserId(userId);
    const targetDevices = request.publicKeyId ? devices.filter((device) => device.id === request.publicKeyId) : devices;

    if (targetDevices.length === 0) {
      return {
        success: false,
        message: 'device not registered',
        errorType: TwoFaErrorType.DEVICE_NOT_REGISTERED,
      };
    }

    for (const device of targetDevices) {
      device.status = UserDeviceStatus.REVOKED;
      device.revokedAt = new Date();
      device.revokeReason = 'mpin_revoked';
      await this.userDeviceRepository.save(device);
      await this.auditLogService.record({
        userId,
        event: 'mpin_device_revoked',
        status: AuditEventStatus.SUCCESS,
        deviceId: device.deviceId,
        publicKeyId: device.id,
        context,
      });
    }

    if (request.revokeAllSessions !== false) {
      await this.sessionService.revokeActiveSessionsForUser(userId, 'mpin_revoked');
    } else {
      await this.sessionService.revokeActiveSessionsForUser(userId, 'mpin_revoked', sessionId);
    }

    return {
      success: true,
      message: 'mpin device revoked successfully',
      user: {
        userId,
      },
    };
  }

  private validateUserCanUseMPIN(user: { blocked: boolean; resetPassword: boolean }): MPINAuthData {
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
      message: 'user can use mpin',
    };
  }

  private async revokeActiveDeviceForUser(userId: string, deviceId: string, reason: string): Promise<void> {
    const device = await this.userDeviceRepository.findActiveForUserDevice(userId, deviceId);
    if (!device) {
      return;
    }

    device.status = UserDeviceStatus.REVOKED;
    device.revokedAt = new Date();
    device.revokeReason = reason;
    await this.userDeviceRepository.save(device);
  }
}
