import { Service } from 'typedi';

export interface AuthServiceUserInfo {
  UCC: string;
  userId: string;
  norenToken: string;
}

/**
 * Client for the third-party auth service.
 * Resolves an id-token to the associated user's phone number.
 *
 * Production: replace the mock body with an actual HTTP call to the auth service,
 * e.g. GET {AUTH_SERVICE_URL}/internal/users/me  with Authorization: Bearer <idToken>
 */
@Service()
export class AuthServiceClient {
  async getUserByIdToken(idToken: string): Promise<AuthServiceUserInfo | null> {
    try {
      // ── MOCK ──────────────────────────────────────────────────────────────
      // In production replace this block with a real HTTP call:
      //
      //   const baseUrl = process.env.AUTH_SERVICE_URL ?? 'http://localhost:4000';
      //   const response = await fetch(`${baseUrl}/internal/users/me`, {
      //     method: 'GET',
      //     headers: {
      //       Authorization: `Bearer ${idToken}`,
      //       'Content-Type': 'application/json',
      //     },
      //   });
      //   if (!response.ok) return null;
      //   const body = await response.json();
      //   return { phone: body.data.mobileNumber, userId: body.data.userId };
      //
      console.log(`[AuthServiceClient Mock] Resolving id-token: ${idToken.slice(0, 12)}...`);

      // Simulate a small network delay
      await new Promise((resolve) => setTimeout(resolve, 10));

      // For dev/test: treat the id-token as a base64-encoded JSON payload
      // e.g. btoa(JSON.stringify({ UCC: 'AB1234', userId: 'uuid-here', norenToken: 'tok' }))
      const decoded = Buffer.from(idToken, 'base64').toString('utf-8').trim();
      let parsed: { UCC?: string; userId?: string; norenToken?: string };
      try {
        parsed = JSON.parse(decoded);
      } catch {
        console.warn('[AuthServiceClient Mock] Could not parse id-token payload as JSON');
        return null;
      }
      if (!parsed.UCC || !parsed.userId || !parsed.norenToken) {
        console.warn('[AuthServiceClient Mock] id-token payload missing required fields');
        return null;
      }

      return { UCC: parsed.UCC, userId: parsed.userId, norenToken: parsed.norenToken };
      // ── END MOCK ──────────────────────────────────────────────────────────
    } catch (error) {
      console.error('[AuthServiceClient] Error resolving id-token:', error);
      return null;
    }
  }
}
