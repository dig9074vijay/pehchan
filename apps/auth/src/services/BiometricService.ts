import { Inject, Service } from 'typedi';
import { AuditEventStatus } from '../entity/AuditLog';
import { LocalAuthMethod, UserDeviceStatus } from '../enum/AuthEnum';
import { EnableBiometricRequest, TwoFaChallengeRequest, TwoFaErrorType, TwoFaVerifyRequest } from '../interfaces/AuthModel';
import { TwoFaResult } from '../dto/auth.dto';
import { RequestContextMeta } from '../interfaces/SessionModel';
import { UserDeviceRepository } from '../repository/UserDeviceRepository';
import { AuditLogService } from './AuditLogService';
import { DeviceAuthChallengeService } from './DeviceAuthChallengeService';
import { SessionService } from './SessionService';

@Service()
export class BiometricService {
  @Inject()
  private userDeviceRepository!: UserDeviceRepository;

  @Inject()
  private deviceAuthChallengeService!: DeviceAuthChallengeService;

  @Inject()
  private sessionService!: SessionService;

  @Inject()
  private auditLogService!: AuditLogService;

  async enableBiometric(userId: string, request: EnableBiometricRequest, context: RequestContextMeta): Promise<TwoFaResult> {
    const device = await this.userDeviceRepository.findById(request.publicKeyId);
    if (!device || device.userId !== userId || device.deviceId !== context.deviceID || device.status !== UserDeviceStatus.ACTIVE) {
      return {
        success: false,
        message: 'device not registered',
        errorType: TwoFaErrorType.DEVICE_NOT_REGISTERED,
      };
    }

    if (device.deviceFingerprintHash !== context.deviceFingerprintHash) {
      return {
        success: false,
        message: 'device fingerprint mismatch',
        errorType: TwoFaErrorType.DEVICE_FINGERPRINT_MISMATCH,
      };
    }

    device.biometricEnabled = true;
    device.biometricEnabledAt = new Date();
    await this.userDeviceRepository.save(device);

    await this.auditLogService.record({
      userId,
      event: 'biometric_enabled',
      status: AuditEventStatus.SUCCESS,
      deviceId: device.deviceId,
      publicKeyId: device.id,
      context,
    });

    return {
      success: true,
      message: 'biometric enabled successfully',
      biometricEnabled: true,
      publicKeyId: device.id,
      user: {
        userId,
      },
    };
  }

  async createChallenge(request: TwoFaChallengeRequest, context: RequestContextMeta): Promise<TwoFaResult> {
    return await this.deviceAuthChallengeService.createChallenge({
      request,
      context,
      authMethod: LocalAuthMethod.BIOMETRIC,
      requireBiometricEnabled: true,
      auditFailureEvent: 'biometric_challenge_failure',
    });
  }

  async verifyChallenge(request: TwoFaVerifyRequest, context: RequestContextMeta): Promise<TwoFaResult> {
    const verified = await this.deviceAuthChallengeService.verifyChallenge({
      request,
      context,
      authMethod: LocalAuthMethod.BIOMETRIC,
      requireBiometricEnabled: true,
      auditFailureEvent: 'biometric_login_failure',
    });

    if (!verified.success) {
      return verified.response;
    }

    const session = await this.sessionService.createSession({
      userId: verified.user.userId,
      context,
    });

    await this.auditLogService.record({
      userId: verified.user.userId,
      event: 'biometric_login_success',
      status: AuditEventStatus.SUCCESS,
      deviceId: verified.device.deviceId,
      publicKeyId: verified.device.id,
      context,
    });

    return {
      success: true,
      message: 'biometric verified successfully',
      authMethod: LocalAuthMethod.BIOMETRIC,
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
}
