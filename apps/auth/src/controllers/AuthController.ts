import { JsonController, Get, Post, HttpCode, Body, Res, UseBefore, Req, HeaderParam } from 'routing-controllers';
import { Service, Inject } from 'typedi';
import { Request, Response } from 'express';
import { RateLimitError } from '../classes/RateLimitError';
import { AuthService } from '../services/AuthService';
import { BiometricService } from '../services/BiometricService';
import { DeviceFingerprintService } from '../services/DeviceFingerprintService';
import { MPINService } from '../services/MPINService';
import {
  SendOTPRequest,
  OTPErrorType,
  ResendLoginOTPRequest,
  VerifyLoginOTPRequest,
  RefreshTokenRequest,
  CreateUserRequest,
  CreateUserErrorType,
  EnableBiometricRequest,
  TwoFaErrorType,
  TwoFaChallengeRequest,
  TwoFaVerifyRequest,
  RegisterMPINDeviceRequest,
  ResetMPINDeviceRequest,
  RevokeMPINDeviceRequest,
} from '../interfaces/AuthModel';
import {
  validateRefreshTokenRequest,
  validateEnableBiometricRequest,
  validateMobileDeviceHeaders,
  validateChallengeRequest,
  validateAuthVerifyRequest,
  validateRequestId,
  validateRegisterMPINDeviceRequest,
  validateResetMPINDeviceRequest,
  validateRevokeMPINDeviceRequest,
  validateSendOTPRequest,
  validateVerifyLoginOTPRequest,
  validateCreateUserRequest,
} from '../middlewares/AuthValidationMiddleware';
import { authenticateSetupRequest, authenticateRequest } from '../middlewares/AuthTokenMiddleware';
import { SESSION_HEADER_NAME } from '../constants/AppConstants';
import { AuthenticatedRequestContext } from '../interfaces/SessionModel';

@Service()
@JsonController()
export class AuthController {
  @Inject()
  private authService!: AuthService;

  @Inject()
  private mpinService!: MPINService;

  @Inject()
  private biometricService!: BiometricService;

  @Inject()
  private deviceFingerprintService!: DeviceFingerprintService;

  @Get('/health')
  public async healthCheck(): Promise<any> {
    return {
      success: true,
      message: 'Auth service is healthy',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('/send-otp')
  @HttpCode(200)
  @UseBefore(validateSendOTPRequest)
  public async sendOTP(@Body() sendOTPRequest: SendOTPRequest, @Res() res: Response): Promise<any> {
    const logger = console;

    try {
      const result = await this.authService.sendOTP(sendOTPRequest);

      // Handle service response
      if (!result.success) {
        switch (result.errorType) {
          case OTPErrorType.RATE_LIMIT_EXCEEDED:
            return res.status(429).json({ message: result.message });
          case OTPErrorType.REQUEST_TOO_EARLY:
            return res.status(425).json({ message: result.message });
          case OTPErrorType.USER_BLOCKED:
            return res.status(403).json({ message: result.message, isBlocked: true });
          case OTPErrorType.PASSWORD_RESET_REQUIRED:
            return res.status(400).json({ message: result.message, resetRequired: true });
          default:
            return res.status(400).json({ message: result.message });
        }
      }

      // Success response
      return res.status(200).json({
        success: true,
        message: result.message,
        requestId: result.requestId,
      });
    } catch (error) {
      logger.error('Error sending OTP', { error });

      if (error instanceof RateLimitError) {
        return res.status(429).json({ message: error.message });
      }

      return res.status(500).json({ message: 'error processing request' });
    }
  }

  @Post('/resend-otp')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateRequestId)
  public async resendLoginOTP(@Body() resendRequest: ResendLoginOTPRequest, @Req() req: Request, @Res() res: Response): Promise<any> {
    const logger = console;

    try {
      const result = await this.authService.resendLoginOTP(resendRequest, this.deviceFingerprintService.createFromHeaders(req));

      if (!result.success) {
        switch (result.errorType) {
          case OTPErrorType.RATE_LIMIT_EXCEEDED:
            return res.status(429).json({ message: result.message });
          case OTPErrorType.REQUEST_TOO_EARLY:
            return res.status(result.message === 'otp request too early' ? 425 : 400).json({ message: result.message });
          case OTPErrorType.USER_BLOCKED:
            return res.status(403).json({ message: result.message, isBlocked: true });
          case OTPErrorType.PASSWORD_RESET_REQUIRED:
            return res.status(400).json({ message: result.message, resetRequired: true });
          case OTPErrorType.REQUEST_EXPIRED:
            return res.status(422).json({ message: result.message });
          case OTPErrorType.DEVICE_FINGERPRINT_MISMATCH:
            return res.status(401).json({ message: result.message });
          default:
            return res.status(400).json({ message: result.message });
        }
      }

      if (result.twoFaPreference) {
        return res.status(200).json({
          success: true,
          requestId: result.requestId,
          twoFaPreference: result.twoFaPreference,
          user: result.user,
        });
      }

      return res.status(200).json({
        success: true,
        message: result.message,
        requestId: result.requestId,
        recipient: result.recipient,
      });
    } catch (error) {
      logger.error('Error resending OTP', { error });

      if (error instanceof RateLimitError) {
        return res.status(429).json({ message: error.message });
      }

      return res.status(500).json({ message: 'error processing request' });
    }
  }

  @Post('/verify-otp')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateVerifyLoginOTPRequest)
  public async verifyLoginOTP(@Body() verifyRequest: VerifyLoginOTPRequest, @Req() req: Request, @Res() res: Response): Promise<any> {
    const logger = console;

    try {
      const result = await this.authService.verifyLoginOTP(verifyRequest, this.deviceFingerprintService.createFromHeaders(req));

      if (!result.success) {
        switch (result.errorType) {
          case OTPErrorType.INVALID_OR_EXPIRED_REQUEST:
            return res.status(400).json({ message: result.message });
          case OTPErrorType.REQUEST_EXPIRED:
            return res.status(422).json({ message: result.message });
          case OTPErrorType.USER_NOT_FOUND:
            return res.status(400).json({ message: result.message });
          case OTPErrorType.USER_BLOCKED:
            return res.status(403).json({ message: result.message, isBlocked: result.isBlocked ?? true });
          case OTPErrorType.PASSWORD_RESET_REQUIRED:
            return res.status(400).json({ message: result.message, resetRequired: result.resetRequired ?? true });
          case OTPErrorType.DEVICE_FINGERPRINT_MISMATCH:
            return res.status(401).json({ message: result.message });
          default:
            return res.status(400).json({ message: result.message });
        }
      }

      return res.status(200).json({
        success: true,
        message: result.message,
        setupToken: result.setupToken,
        setupExpiresIn: result.setupExpiresIn,
        twoFaPreference: result.twoFaPreference,
        user: result.user,
      });
    } catch (error) {
      logger.error('Error verifying login OTP', { error });
      return res.status(500).json({ message: 'error processing request' });
    }
  }

  @Post('/mpin/register')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(authenticateSetupRequest)
  @UseBefore(validateRegisterMPINDeviceRequest)
  public async registerMPINDevice(
    @Body() registerRequest: RegisterMPINDeviceRequest,
    @Req() req: Request,
    @Res() res: Response
  ): Promise<any> {
    const auth = (req as Request & { auth?: AuthenticatedRequestContext }).auth;

    if (!auth) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await this.mpinService.registerDevice(
      auth.userId,
      registerRequest,
      this.deviceFingerprintService.createFromHeaders(req)
    );

    if (!result.success) {
      return this.send2FAError(res, result);
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      publicKeyId: result.publicKeyId,
      biometricRequired: true,
      biometricEnabled: false,
      user: result.user,
    });
  }

  @Post('/mpin/challenge')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateChallengeRequest)
  public async createMPINChallenge(
    @Body() challengeRequest: TwoFaChallengeRequest,
    @Req() req: Request,
    @Res() res: Response
  ): Promise<any> {
    const logger = console;

    try {
      const result = await this.mpinService.createChallenge(challengeRequest, this.deviceFingerprintService.createFromHeaders(req));

      if (!result.success) {
        return this.send2FAError(res, result);
      }

      return res.status(200).json({
        challengeId: result.challengeId,
        nonce: result.nonce,
        expiresIn: result.expiresIn,
        authMethod: result.authMethod,
      });
    } catch (error) {
      logger.error('Error creating MPIN challenge', { error });
      return res.status(500).json({ message: 'error processing request' });
    }
  }

  @Post('/mpin/verify')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateAuthVerifyRequest)
  public async verifyMPINChallenge(@Body() verifyRequest: TwoFaVerifyRequest, @Req() req: Request, @Res() res: Response): Promise<any> {
    const logger = console;

    try {
      const result = await this.mpinService.verifyChallenge(verifyRequest, this.deviceFingerprintService.createFromHeaders(req));

      if (!result.success) {
        return this.send2FAError(res, result);
      }

      return res.status(200).json({
        success: true,
        message: result.message,
        biometricRequired: result.biometricRequired,
        biometricEnabled: result.biometricEnabled,
        biometricSetupToken: result.biometricSetupToken,
        biometricSetupExpiresIn: result.biometricSetupExpiresIn,
        authToken: result.authToken,
        refreshToken: result.refreshToken,
        sessionToken: result.sessionToken,
        sessionId: result.sessionId,
        tokenType: result.tokenType,
        expiresIn: result.expiresIn,
        refreshExpiresIn: result.refreshExpiresIn,
        user: result.user,
      });
    } catch (error) {
      logger.error('Error verifying MPIN challenge', { error });
      return res.status(500).json({ message: 'error processing request' });
    }
  }

  @Post('/biometric/enable')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(authenticateSetupRequest)
  @UseBefore(validateEnableBiometricRequest)
  public async enableBiometric(@Body() enableRequest: EnableBiometricRequest, @Req() req: Request, @Res() res: Response): Promise<any> {
    const auth = (req as Request & { auth?: AuthenticatedRequestContext }).auth;

    if (!auth) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await this.biometricService.enableBiometric(
      auth.userId,
      enableRequest,
      this.deviceFingerprintService.createFromHeaders(req)
    );

    if (!result.success) {
      return this.send2FAError(res, result);
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      biometricEnabled: result.biometricEnabled,
      publicKeyId: result.publicKeyId,
      user: result.user,
    });
  }

  @Post('/biometric/challenge')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateChallengeRequest)
  public async createBiometricChallenge(
    @Body() challengeRequest: TwoFaChallengeRequest,
    @Req() req: Request,
    @Res() res: Response
  ): Promise<any> {
    const result = await this.biometricService.createChallenge(challengeRequest, this.deviceFingerprintService.createFromHeaders(req));

    if (!result.success) {
      return this.send2FAError(res, result);
    }

    return res.status(200).json({
      challengeId: result.challengeId,
      nonce: result.nonce,
      expiresIn: result.expiresIn,
      authMethod: result.authMethod,
    });
  }

  @Post('/biometric/verify')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateAuthVerifyRequest)
  public async verifyBiometricChallenge(
    @Body() verifyRequest: TwoFaVerifyRequest,
    @Req() req: Request,
    @Res() res: Response
  ): Promise<any> {
    const result = await this.biometricService.verifyChallenge(verifyRequest, this.deviceFingerprintService.createFromHeaders(req));

    if (!result.success) {
      return this.send2FAError(res, result);
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      authMethod: result.authMethod,
      biometricEnabled: result.biometricEnabled,
      authToken: result.authToken,
      refreshToken: result.refreshToken,
      sessionToken: result.sessionToken,
      sessionId: result.sessionId,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
      refreshExpiresIn: result.refreshExpiresIn,
      user: result.user,
    });
  }

  @Post('/mpin/reset')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(authenticateRequest)
  @UseBefore(validateResetMPINDeviceRequest)
  public async resetMPINDevice(@Body() resetRequest: ResetMPINDeviceRequest, @Req() req: Request, @Res() res: Response): Promise<any> {
    const auth = (req as Request & { auth?: AuthenticatedRequestContext }).auth;

    if (!auth) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await this.mpinService.resetDevice(auth.userId, resetRequest, this.deviceFingerprintService.createFromHeaders(req));

    if (!result.success) {
      return this.send2FAError(res, result);
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      publicKeyId: result.publicKeyId,
      user: result.user,
    });
  }

  @Post('/mpin/revoke')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(authenticateRequest)
  @UseBefore(validateRevokeMPINDeviceRequest)
  public async revokeMPINDevice(@Body() revokeRequest: RevokeMPINDeviceRequest, @Req() req: Request, @Res() res: Response): Promise<any> {
    const auth = (req as Request & { auth?: AuthenticatedRequestContext }).auth;

    if (!auth) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const result = await this.mpinService.revokeDevice(
      auth.userId,
      auth.sessionId,
      revokeRequest,
      this.deviceFingerprintService.createFromHeaders(req)
    );

    if (!result.success) {
      return this.send2FAError(res, result);
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      user: result.user,
    });
  }

  @Post('/refresh-token')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateRefreshTokenRequest)
  public async refreshToken(
    @Body() refreshRequest: RefreshTokenRequest,
    @HeaderParam(SESSION_HEADER_NAME) sessionToken: string,
    @Req() req: Request,
    @Res() res: Response
  ): Promise<any> {
    try {
      if (!sessionToken) {
        return res.status(400).json({ message: 'Session token is required' });
      }

      const result = await this.authService.refreshToken(
        refreshRequest,
        sessionToken,
        this.deviceFingerprintService.createFromHeaders(req)
      );

      return res.status(200).json(result);
    } catch (error) {
      return res.status(401).json({
        message: error instanceof Error ? error.message : 'Unable to refresh token',
      });
    }
  }

  @Get('/verify-token')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(authenticateRequest)
  public async verifyToken(@Req() req: Request, @Res() res: Response): Promise<any> {
    const auth = (req as Request & { auth?: AuthenticatedRequestContext }).auth;

    return res.status(200).json({
      success: true,
      message: 'token verified successfully',
      data: auth
        ? {
            userId: auth.userId,
            sessionId: auth.sessionId,
            deviceType: auth.deviceType,
            deviceID: auth.deviceID,
          }
        : null,
    });
  }

  @Post('/logout')
  @HttpCode(200)
  @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(authenticateRequest)
  public async logout(@Req() req: Request, @Res() res: Response): Promise<any> {
    const auth = (req as Request & { auth?: AuthenticatedRequestContext }).auth;

    if (!auth) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    await this.authService.logout(auth.sessionId);

    return res.status(200).json({
      success: true,
      message: 'logged out successfully',
    });
  }

  @Post('/create-user')
  @HttpCode(201)
  @UseBefore(validateCreateUserRequest)
  public async createUser(@Body() createUserRequest: CreateUserRequest, @Res() res: Response): Promise<any> {
    const logger = console;

    try {
      const result = await this.authService.createUser(createUserRequest.mobileNumber, createUserRequest.email);

      if (!result.success) {
        switch (result.errorType) {
          case CreateUserErrorType.USER_ALREADY_EXISTS:
            return res.status(400).json({ message: result.message });
          case CreateUserErrorType.ERROR_CREATING_USER:
            return res.status(422).json({ message: result.message });
          default:
            return res.status(400).json({ message: result.message });
        }
      }

      return res.status(201).json({
        success: true,
        message: result.message,
        user: result.user,
      });
    } catch (error) {
      logger.error('Error creating user', { error });
      return res.status(500).json({
        success: false,
        message: 'error creating user',
      });
    }
  }

  private send2FAError(
    res: Response,
    result: { message: string; errorType?: TwoFaErrorType; lockedUntil?: number; remainingAttempts?: number }
  ): any {
    switch (result.errorType) {
      case TwoFaErrorType.USER_BLOCKED:
        return res.status(403).json({ message: result.message, isBlocked: true });
      case TwoFaErrorType.PASSWORD_RESET_REQUIRED:
        return res.status(400).json({ message: result.message, resetRequired: true });
      case TwoFaErrorType.DEVICE_LOCKED:
        return res.status(423).json({ message: result.message, lockedUntil: result.lockedUntil });
      case TwoFaErrorType.INVALID_SIGNATURE:
        return res.status(401).json({ message: result.message, remainingAttempts: result.remainingAttempts });
      case TwoFaErrorType.DEVICE_FINGERPRINT_MISMATCH:
        return res.status(401).json({ message: result.message });
      case TwoFaErrorType.INVALID_OR_EXPIRED_CHALLENGE:
        return res.status(422).json({ message: result.message });
      case TwoFaErrorType.INVALID_PUBLIC_KEY:
        return res.status(400).json({ message: result.message });
      case TwoFaErrorType.BIOMETRIC_REQUIRED:
        return res.status(403).json({ message: result.message, biometricRequired: true });
      case TwoFaErrorType.BIOMETRIC_NOT_ENABLED:
        return res.status(403).json({ message: result.message, biometricEnabled: false });
      case TwoFaErrorType.USER_NOT_FOUND:
      case TwoFaErrorType.DEVICE_NOT_REGISTERED:
        return res.status(400).json({ message: result.message });
      default:
        return res.status(400).json({ message: result.message });
    }
  }
}
