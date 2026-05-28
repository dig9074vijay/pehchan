import { ExpressMiddlewareInterface, UnauthorizedError } from 'routing-controllers';
import { Service } from 'typedi';
import { Request, Response, NextFunction } from 'express';
import { ApplicationRepository } from '../repository/ApplicationRepository';

export interface IdTokenRequest extends Request {
  idToken?: string;
  user?: {
    userId: string;
    applicationId?: string;
  };
}

/**
 * Middleware that parses the id-token header injected by the auth service.
 * Decodes the userId from the token, looks up the applicationId, and attaches
 * both to request.user for downstream use via @CurrentUser().
 */
@Service()
export class IdTokenMiddleware implements ExpressMiddlewareInterface {
  constructor(private applicationRepository: ApplicationRepository) {}

  async use(request: IdTokenRequest, _response: Response, next: NextFunction): Promise<void> {
    const idToken = request.headers['id-token'] as string | undefined;

    if (!idToken) {
      return next(new UnauthorizedError('id-token header is missing'));
    }

    let userId: string;
    try {
      const decoded = Buffer.from(idToken, 'base64').toString('utf-8').trim();
      const parsed = JSON.parse(decoded) as { userId?: string };
      if (!parsed.userId) {
        return next(new UnauthorizedError('id-token is missing userId'));
      }
      userId = parsed.userId;
    } catch {
      return next(new UnauthorizedError('id-token is malformed'));
    }

    const application = await this.applicationRepository.findByUserId(userId);

    request.user = {
      userId,
      applicationId: application?.id,
    };
    request.idToken = idToken;

    next();
  }
}
