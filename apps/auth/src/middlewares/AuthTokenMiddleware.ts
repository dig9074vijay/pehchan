import { NextFunction, Request, Response } from 'express';
import { Container } from 'typedi';
import { TokenService } from '../services/TokenService';
import { SessionService } from '../services/SessionService';
import { DeviceFingerprintService } from '../services/DeviceFingerprintService';
import { SESSION_HEADER_NAME } from '../constants/AppConstants';

export async function authenticateRequest(request: Request, response: Response, next: NextFunction): Promise<void> {
  try {
    const tokenService = Container.get(TokenService);
    const sessionService = Container.get(SessionService);
    const deviceFingerprintService = Container.get(DeviceFingerprintService);

    const accessToken = tokenService.extractBearerToken(request.header('authorization'));
    const sessionToken = request.header(SESSION_HEADER_NAME);

    if (!accessToken || !sessionToken) {
      response.status(401).json({ message: 'Authentication required' });
      return;
    }

    const accessPayload = tokenService.verifyAccessToken(accessToken);
    const deviceContext = deviceFingerprintService.createFromHeaders(request);
    const session = await sessionService.verifyActiveSession(accessPayload.sid, sessionToken, deviceContext);

    (request as Request & { auth?: unknown }).auth = {
      userId: accessPayload.sub,
      sessionId: session.id,
      sessionToken,
      accessToken,
      deviceType: session.deviceType,
      deviceID: session.deviceId,
    };

    next();
  } catch (error) {
    response.status(401).json({
      message: error instanceof Error ? error.message : 'Authentication failed',
    });
  }
}

export async function authenticateSetupRequest(request: Request, response: Response, next: NextFunction): Promise<void> {
  try {
    const tokenService = Container.get(TokenService);
    const deviceFingerprintService = Container.get(DeviceFingerprintService);

    const setupToken = tokenService.extractBearerToken(request.header('authorization'));
    if (!setupToken) {
      response.status(401).json({ message: 'MPIN setup authentication required' });
      return;
    }

    const setupPayload = tokenService.verifyMPINSetupToken(setupToken);
    const deviceContext = deviceFingerprintService.createFromHeaders(request);

    if (setupPayload.dfp !== deviceContext.deviceFingerprintHash) {
      response.status(401).json({ message: 'Device fingerprint mismatch' });
      return;
    }

    (request as Request & { auth?: unknown }).auth = {
      userId: setupPayload.sub,
      sessionId: '',
      sessionToken: '',
      accessToken: setupToken,
      deviceType: deviceContext.deviceType,
      deviceID: deviceContext.deviceID,
    };

    next();
  } catch (error) {
    response.status(401).json({
      message: error instanceof Error ? error.message : 'MPIN setup authentication failed',
    });
  }
}
