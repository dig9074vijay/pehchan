import { DEVICE_HEADER_PARAMS, OPTIONAL_DEVICE_HEADER_PARAMS } from '../dto/auth.dto';

const BEARER_AUTH = [{ BearerAuth: [] }];
const SESSION_TOKEN_PARAM = { $ref: '#/components/parameters/XSessionToken' };

export const HEALTH_CHECK_OPENAPI = {
  summary: 'Health check',
  description: 'Returns service health status',
  tags: ['Health'],
};

export const SEND_OTP_OPENAPI = {
  summary: 'Send OTP',
  description: 'Send an OTP to the provided mobile number to begin the login flow',
  tags: ['OTP'],
};

export const RESEND_OTP_OPENAPI = {
  summary: 'Resend OTP',
  description: 'Resend the OTP for an active login request',
  tags: ['OTP'],
  parameters: DEVICE_HEADER_PARAMS,
};

export const VERIFY_OTP_OPENAPI = {
  summary: 'Verify OTP',
  description: 'Verify the OTP. On success returns a short-lived setup token for MPIN/biometric device registration',
  tags: ['OTP'],
  parameters: OPTIONAL_DEVICE_HEADER_PARAMS,
};

export const REGISTER_MPIN_OPENAPI = {
  summary: 'Register MPIN device',
  description: 'Register a public key for MPIN authentication. Requires a valid setup token from /verify-otp',
  tags: ['MPIN'],
  security: BEARER_AUTH,
  parameters: DEVICE_HEADER_PARAMS,
};

export const MPIN_CHALLENGE_OPENAPI = {
  summary: 'Create MPIN challenge',
  description: 'Request a nonce challenge to sign with the device MPIN private key',
  tags: ['MPIN'],
  parameters: DEVICE_HEADER_PARAMS,
};

export const VERIFY_MPIN_OPENAPI = {
  summary: 'Verify MPIN challenge',
  description: 'Verify the signed challenge to authenticate. Returns a full auth token set on success',
  tags: ['MPIN'],
  parameters: DEVICE_HEADER_PARAMS,
};

export const ENABLE_BIOMETRIC_OPENAPI = {
  summary: 'Enable biometric',
  description: 'Register a biometric public key for the authenticated user. Requires a valid setup token',
  tags: ['Biometric'],
  security: BEARER_AUTH,
  parameters: DEVICE_HEADER_PARAMS,
};

export const BIOMETRIC_CHALLENGE_OPENAPI = {
  summary: 'Create biometric challenge',
  description: 'Request a nonce challenge to sign with the device biometric private key',
  tags: ['Biometric'],
  parameters: DEVICE_HEADER_PARAMS,
};

export const VERIFY_BIOMETRIC_OPENAPI = {
  summary: 'Verify biometric challenge',
  description: 'Verify the signed biometric challenge. Returns a full auth token set on success',
  tags: ['Biometric'],
  parameters: DEVICE_HEADER_PARAMS,
};

export const RESET_MPIN_OPENAPI = {
  summary: 'Reset MPIN device',
  description: "Replace the registered public key for the authenticated user's device",
  tags: ['MPIN'],
  security: BEARER_AUTH,
  parameters: DEVICE_HEADER_PARAMS,
};

export const REVOKE_MPIN_OPENAPI = {
  summary: 'Revoke MPIN device',
  description: 'Revoke the registered MPIN device key for the authenticated user. Optionally revoke all active sessions',
  tags: ['MPIN'],
  security: BEARER_AUTH,
  parameters: DEVICE_HEADER_PARAMS,
};

export const REFRESH_TOKEN_OPENAPI = {
  summary: 'Refresh auth token',
  description: 'Exchange a valid refresh token for a new auth token set. Requires the x-session-token header',
  tags: ['Session'],
  parameters: [SESSION_TOKEN_PARAM, ...DEVICE_HEADER_PARAMS] as any,
};

export const VERIFY_TOKEN_OPENAPI = {
  summary: 'Verify auth token',
  description: 'Validate a Bearer auth token and return the decoded session context',
  tags: ['Session'],
  security: BEARER_AUTH,
  parameters: DEVICE_HEADER_PARAMS,
};

export const LOGOUT_OPENAPI = {
  summary: 'Logout',
  description: 'Invalidate the current session and revoke all associated tokens',
  tags: ['Session'],
  security: BEARER_AUTH,
  parameters: DEVICE_HEADER_PARAMS,
};
