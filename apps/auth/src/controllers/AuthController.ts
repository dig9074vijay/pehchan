import { JsonController, Get, Post, HttpCode, Body, Res, UseBefore, Req, HeaderParam } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Service, Inject } from 'typedi';
import {
  HEALTH_CHECK_OPENAPI,
  SEND_OTP_OPENAPI,
  RESEND_OTP_OPENAPI,
  VERIFY_OTP_OPENAPI,
  REGISTER_MPIN_OPENAPI,
  MPIN_CHALLENGE_OPENAPI,
  VERIFY_MPIN_OPENAPI,
  ENABLE_BIOMETRIC_OPENAPI,
  BIOMETRIC_CHALLENGE_OPENAPI,
  VERIFY_BIOMETRIC_OPENAPI,
  RESET_MPIN_OPENAPI,
  REVOKE_MPIN_OPENAPI,
  REFRESH_TOKEN_OPENAPI,
  VERIFY_TOKEN_OPENAPI,
  LOGOUT_OPENAPI,
} from '../docs/auth-swagger';
import { Request, Response } from 'express';
import { RateLimitError } from '../classes/RateLimitError';
import { AuthService } from '../services/AuthService';
import { BiometricService } from '../services/BiometricService';
import { DeviceFingerprintService } from '../services/DeviceFingerprintService';
import { MPINService } from '../services/MPINService';
import { OTPErrorType, TwoFaErrorType } from '../interfaces/AuthModel';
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
} from '../middlewares/AuthValidationMiddleware';
import { authenticateSetupRequest, authenticateRequest } from '../middlewares/AuthTokenMiddleware';
import { SESSION_HEADER_NAME } from '../constants/AppConstants';
import { AuthenticatedRequestContext } from '../interfaces/SessionModel';
import {
  SendOTPBody,
  ResendOTPBody,
  VerifyOTPBody,
  RegisterMPINBody,
  MPINChallengeBody,
  MPINVerifyBody,
  EnableBiometricBody,
  ResetMPINBody,
  RevokeMPINBody,
  RefreshTokenBody,
  // Response DTOs
  HealthResponse,
  OTPSentResponse,
  OTPResentResponse,
  OTPVerifyResponse,
  MPINRegisterResponse,
  ChallengeResponse,
  FullAuthResponse,
  BiometricEnableResponse,
  MPINResetResponse,
  MPINRevokeResponse,
  VerifyTokenResponse,
  SimpleSuccessResponse,
  ErrorResponse,
  BlockedErrorResponse,
  LockedErrorResponse,
  InvalidSignatureErrorResponse,
} from '../dto/auth.dto';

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
  @OpenAPI(HEALTH_CHECK_OPENAPI)
  @ResponseSchema(HealthResponse, { description: 'Service is healthy' })
  public async healthCheck(): Promise<any> {
    return {
      success: true,
      message: 'Auth service is healthy',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('/login')
  @HttpCode(200)
  @UseBefore(validateSendOTPRequest)
  @OpenAPI(SEND_OTP_OPENAPI)
  @ResponseSchema(OTPSentResponse, { description: 'OTP sent successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid request or unknown error' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  @ResponseSchema(ErrorResponse, { statusCode: 425, description: 'OTP request too early — previous OTP still valid' })
  @ResponseSchema(ErrorResponse, { statusCode: 429, description: 'Rate limit exceeded' })
  public async sendOTP(@Body() sendOTPRequest: SendOTPBody, @Res() res: Response): Promise<any> {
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
  // @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateRequestId)
  @OpenAPI(RESEND_OTP_OPENAPI)
  @ResponseSchema(OTPResentResponse, { description: 'OTP resent successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid request or request expired' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Device fingerprint mismatch' })
  @ResponseSchema(ErrorResponse, { statusCode: 422, description: 'OTP request expired' })
  @ResponseSchema(ErrorResponse, { statusCode: 425, description: 'OTP request too early' })
  @ResponseSchema(ErrorResponse, { statusCode: 429, description: 'Rate limit exceeded' })
  public async resendLoginOTP(@Body() resendRequest: ResendOTPBody, @Req() req: Request, @Res() res: Response): Promise<any> {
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
  // @UseBefore(validateMobileDeviceHeaders)
  @UseBefore(validateVerifyLoginOTPRequest)
  @OpenAPI(VERIFY_OTP_OPENAPI)
  @ResponseSchema(OTPVerifyResponse, { description: 'OTP verified — setup token issued' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid or expired OTP / request' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Device fingerprint mismatch' })
  @ResponseSchema(ErrorResponse, { statusCode: 422, description: 'OTP request expired' })
  public async verifyLoginOTP(@Body() verifyRequest: VerifyOTPBody, @Req() _req: Request, @Res() res: Response): Promise<any> {
    const logger = console;

    try {
      const result = await this.authService.verifyLoginOTP(verifyRequest);

      if (!result.success) {
        switch (result.errorType) {
          case OTPErrorType.INVALID_OR_EXPIRED_REQUEST:
            return res.status(400).json({ message: result.message });
          case OTPErrorType.REQUEST_EXPIRED:
            return res.status(422).json({ message: result.message });
          case OTPErrorType.USER_NOT_FOUND:
            return res.status(400).json({ message: result.message });
          case OTPErrorType.DEVICE_FINGERPRINT_MISMATCH:
            return res.status(401).json({ message: result.message });
          default:
            return res.status(400).json({ message: result.message });
        }
      }

      return res.status(200).json({
        success: true,
        message: result.message,
        token: result.token,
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
  @OpenAPI(REGISTER_MPIN_OPENAPI)
  @ResponseSchema(MPINRegisterResponse, { description: 'MPIN device registered successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid public key or device not found' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Unauthorized — invalid or missing setup token' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  public async registerMPINDevice(@Body() registerRequest: RegisterMPINBody, @Req() req: Request, @Res() res: Response): Promise<any> {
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
  @OpenAPI(MPIN_CHALLENGE_OPENAPI)
  @ResponseSchema(ChallengeResponse, { description: 'Challenge created successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Device not registered or invalid request' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  @ResponseSchema(LockedErrorResponse, { statusCode: 423, description: 'Device is locked' })
  public async createMPINChallenge(@Body() challengeRequest: MPINChallengeBody, @Req() req: Request, @Res() res: Response): Promise<any> {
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
  @OpenAPI(VERIFY_MPIN_OPENAPI)
  @ResponseSchema(FullAuthResponse, { description: 'Authentication successful — token set issued' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid public key or device not found' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked or biometric required' })
  @ResponseSchema(InvalidSignatureErrorResponse, { statusCode: 401, description: 'Invalid signature' })
  @ResponseSchema(LockedErrorResponse, { statusCode: 423, description: 'Device locked due to too many failures' })
  @ResponseSchema(ErrorResponse, { statusCode: 422, description: 'Challenge expired or invalid' })
  public async verifyMPINChallenge(@Body() verifyRequest: MPINVerifyBody, @Req() req: Request, @Res() res: Response): Promise<any> {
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
  @OpenAPI(ENABLE_BIOMETRIC_OPENAPI)
  @ResponseSchema(BiometricEnableResponse, { description: 'Biometric enabled successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid request or public key' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Unauthorized — invalid or missing setup token' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  public async enableBiometric(@Body() enableRequest: EnableBiometricBody, @Req() req: Request, @Res() res: Response): Promise<any> {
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
  @OpenAPI(BIOMETRIC_CHALLENGE_OPENAPI)
  @ResponseSchema(ChallengeResponse, { description: 'Challenge created successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Device not registered or biometric not enabled' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  @ResponseSchema(LockedErrorResponse, { statusCode: 423, description: 'Device is locked' })
  public async createBiometricChallenge(
    @Body() challengeRequest: MPINChallengeBody,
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
  @OpenAPI(VERIFY_BIOMETRIC_OPENAPI)
  @ResponseSchema(FullAuthResponse, { description: 'Authentication successful — token set issued' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Device not registered or invalid request' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  @ResponseSchema(InvalidSignatureErrorResponse, { statusCode: 401, description: 'Invalid biometric signature' })
  @ResponseSchema(LockedErrorResponse, { statusCode: 423, description: 'Device locked due to too many failures' })
  @ResponseSchema(ErrorResponse, { statusCode: 422, description: 'Challenge expired or invalid' })
  public async verifyBiometricChallenge(@Body() verifyRequest: MPINVerifyBody, @Req() req: Request, @Res() res: Response): Promise<any> {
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
  @OpenAPI(RESET_MPIN_OPENAPI)
  @ResponseSchema(MPINResetResponse, { description: 'MPIN device reset successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid public key or device not found' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Unauthorized — invalid or missing auth token' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  public async resetMPINDevice(@Body() resetRequest: ResetMPINBody, @Req() req: Request, @Res() res: Response): Promise<any> {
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
  @OpenAPI(REVOKE_MPIN_OPENAPI)
  @ResponseSchema(MPINRevokeResponse, { description: 'MPIN device revoked successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Device not found' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Unauthorized — invalid or missing auth token' })
  @ResponseSchema(BlockedErrorResponse, { statusCode: 403, description: 'User is blocked' })
  public async revokeMPINDevice(@Body() revokeRequest: RevokeMPINBody, @Req() req: Request, @Res() res: Response): Promise<any> {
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
  @OpenAPI(REFRESH_TOKEN_OPENAPI)
  @ResponseSchema(FullAuthResponse, { description: 'New token set issued' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Session token missing or invalid request' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Refresh token invalid or expired' })
  public async refreshToken(
    @Body() refreshRequest: RefreshTokenBody,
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
  @OpenAPI(VERIFY_TOKEN_OPENAPI)
  @ResponseSchema(VerifyTokenResponse, { description: 'Token is valid — session context returned' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Token invalid or expired' })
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
  @OpenAPI(LOGOUT_OPENAPI)
  @ResponseSchema(SimpleSuccessResponse, { description: 'Logged out successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 401, description: 'Unauthorized — invalid or missing auth token' })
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
