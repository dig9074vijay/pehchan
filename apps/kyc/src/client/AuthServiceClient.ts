import { Service } from 'typedi';

/**
 * Payload injected into the id-token header by the auth middleware.
 * The auth service validates the request and forwards this decoded payload.
 */
export interface IdTokenPayload {
  userId: string;
}

export interface AuthServiceUserResponse {
  userId: string;
  mobileNumber: string;
}

export interface AuthServiceUserInfo {
  userId: string;
  phone: string;
}

@Service()
export class AuthServiceClient {
  /**
   * Decodes the id-token injected by the auth middleware.
   * The middleware already validates the token, so we only need to parse the payload.
   */
  decodeIdToken(idToken: string): IdTokenPayload | null {
    try {
      // id-token is a base64-encoded JSON payload set by the auth middleware
      const decoded = Buffer.from(idToken, 'base64').toString('utf-8').trim();
      const parsed = JSON.parse(decoded) as Partial<IdTokenPayload>;
      if (!parsed.userId) {
        return null;
      }
      return { userId: parsed.userId };
    } catch {
      return null;
    }
  }

  /**
   * Calls the auth service to retrieve the user's phone number.
   * POST/GET {AUTH_SERVICE_BASE_URL}/auth/internal/user — id-token passed in header.
   */
  async getUserPhone(idToken: string): Promise<string | null> {
    try {
      if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'local') {
        return process.env.MOCK_USER_PHONE ?? '9876543210';
      }

      const baseUrl = process.env.AUTH_SERVICE_BASE_URL;
      if (!baseUrl) throw new Error('AUTH_SERVICE_BASE_URL is not set');

      const response = await fetch(`${baseUrl}/auth/internal/user`, {
        method: 'GET',
        headers: { 'id-token': idToken },
      });
      if (!response.ok) return null;
      const body = (await response.json()) as AuthServiceUserResponse;
      return body.mobileNumber ?? null;
    } catch (error) {
      console.error('[AuthServiceClient] Error fetching user phone:', error);
      return null;
    }
  }

  /**
   * Convenience method: decodes the id-token and fetches the phone in one call.
   */
  async getUserByIdToken(idToken: string): Promise<AuthServiceUserInfo | null> {
    const payload = this.decodeIdToken(idToken);
    if (!payload) return null;

    const phone = await this.getUserPhone(idToken);
    if (!phone) return null;

    return { ...payload, phone };
  }
}
