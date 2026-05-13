import { NextFunction, Request, Response } from 'express';
import {
  CreateUserRequest,
  EnableBiometricRequest,
  MobileDeviceType,
  TwoFaChallengeRequest,
  TwoFaVerifyRequest,
  RefreshTokenRequest,
  RegisterMPINDeviceRequest,
  ResetMPINDeviceRequest,
  RevokeMPINDeviceRequest,
  ResendLoginOTPRequest,
  SendOTPRequest,
  VerifyLoginOTPRequest,
} from '../interfaces/AuthModel';
import {
  APP_VERSION_HEADER_NAME,
  DEVICE_ID_HEADER_NAME,
  DEVICE_MODEL_HEADER_NAME,
  DEVICE_OS_VERSION_HEADER_NAME,
  DEVICE_TYPE_HEADER_NAME,
} from '../constants/AppConstants';
import { DeviceKeyAlgorithm } from '../enum/AuthEnum';

type MutableBody = Record<string, unknown>;

type StringFieldKey<T> = {
  [K in keyof T]-?: T[K] extends string | undefined ? K : never;
}[keyof T];

interface RequiredStringField<T> {
  key: StringFieldKey<T>;
  label: string;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  patternMessage?: string;
  normalize?: boolean;
}

function defineFields<T>() {
  return <TFields extends ReadonlyArray<RequiredStringField<T>>>(fields: TFields) => fields;
}

const REQUEST_ID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MOBILE_NUMBER_PATTERN = /^\+?[0-9]{10,15}$/;
const DEVICE_TYPE_PATTERN = /^(android|ios)$/i;
const DEVICE_OS_VERSION_PATTERN = /^[a-zA-Z0-9._ -]{1,32}$/;
const DEVICE_MODEL_PATTERN = /^[a-zA-Z0-9._ -]{2,128}$/;
const APP_VERSION_PATTERN = /^[a-zA-Z0-9._-]{1,32}$/;
const PUBLIC_KEY_ID_PATTERN = UUID_PATTERN;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]{32,4096}$/;
const PUBLIC_KEY_PATTERN = /^-----BEGIN (RSA )?PUBLIC KEY-----[\s\S]+-----END (RSA )?PUBLIC KEY-----$/;

function isObjectBody(value: unknown): value is MutableBody {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function buildBadRequest(response: Response, message: string): void {
  response.status(400).json({ message });
}

function validateRequiredStringField<T>(body: MutableBody, field: RequiredStringField<T>): string | null {
  const rawValue = body[String(field.key)];

  if (typeof rawValue !== 'string') {
    return `${field.label} is required`;
  }

  const value = field.normalize === false ? rawValue : rawValue.trim();

  if (value.length === 0) {
    return `${field.label} is required`;
  }

  if (field.minLength !== undefined && value.length < field.minLength) {
    return `${field.label} must be at least ${field.minLength} characters`;
  }

  if (field.maxLength !== undefined && value.length > field.maxLength) {
    return `${field.label} must be at most ${field.maxLength} characters`;
  }

  if (field.pattern && !field.pattern.test(value)) {
    return field.patternMessage ?? `${field.label} format is invalid`;
  }

  body[String(field.key)] = value;
  return null;
}

function createBodyValidator<T>(fields: ReadonlyArray<RequiredStringField<T>>) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (!isObjectBody(request.body)) {
      buildBadRequest(response, 'Request body must be a valid JSON object');
      return;
    }

    for (const field of fields) {
      const validationError = validateRequiredStringField<T>(request.body, field);
      if (validationError) {
        buildBadRequest(response, validationError);
        return;
      }
    }

    next();
  };
}

function composeValidators(...validators: Array<(request: Request, response: Response, next: NextFunction) => void>) {
  return (request: Request, response: Response, next: NextFunction): void => {
    let index = 0;
    const runNext = (): void => {
      const validator = validators[index];
      index += 1;
      if (!validator) {
        next();
        return;
      }
      validator(request, response, runNext);
    };
    runNext();
  };
}

const sendOTPFields = defineFields<SendOTPRequest>()([
  {
    key: 'deviceID',
    label: 'Device ID',
    minLength: 8,
    maxLength: 128,
  },
  {
    key: 'deviceType',
    label: 'Device type',
    minLength: 3,
    maxLength: 16,
    pattern: DEVICE_TYPE_PATTERN,
    patternMessage: 'Device type must be android or ios',
  },
  {
    key: 'deviceModel',
    label: 'Device model',
    minLength: 2,
    maxLength: 128,
    pattern: DEVICE_MODEL_PATTERN,
  },
  {
    key: 'osVersion',
    label: 'OS version',
    minLength: 1,
    maxLength: 32,
    pattern: DEVICE_OS_VERSION_PATTERN,
  },
  {
    key: 'appVersion',
    label: 'App version',
    minLength: 1,
    maxLength: 32,
    pattern: APP_VERSION_PATTERN,
  },
  {
    key: 'mobileNumber',
    label: 'Mobile number',
    minLength: 10,
    maxLength: 15,
    pattern: MOBILE_NUMBER_PATTERN,
    patternMessage: 'Mobile number must contain 10 to 15 digits and may start with +',
  },
]);

const resendLoginOTPFields = defineFields<ResendLoginOTPRequest>()([
  {
    key: 'requestId',
    label: 'Request ID',
    minLength: 26,
    maxLength: 26,
    pattern: REQUEST_ID_PATTERN,
    patternMessage: 'Request ID format is invalid',
  },
]);

const verifyLoginOTPFields = defineFields<VerifyLoginOTPRequest>()([
  {
    key: 'requestId',
    label: 'Request ID',
    minLength: 26,
    maxLength: 26,
    pattern: REQUEST_ID_PATTERN,
    patternMessage: 'Request ID format is invalid',
  },
  {
    key: 'otp',
    label: 'OTP',
    minLength: 1,
    maxLength: 64,
  },
]);

const refreshTokenFields = defineFields<RefreshTokenRequest>()([
  {
    key: 'refreshToken',
    label: 'Refresh token',
    minLength: 32,
    maxLength: 4096,
    normalize: false,
  },
]);

const registerMPINDeviceFields = defineFields<RegisterMPINDeviceRequest>()([
  {
    key: 'publicKey',
    label: 'Public key',
    minLength: 64,
    maxLength: 2048,
    pattern: PUBLIC_KEY_PATTERN,
    patternMessage: 'Public key must be a PEM encoded public key',
    normalize: false,
  },
]);

const twoFaChallengeFields = defineFields<TwoFaChallengeRequest>()([
  {
    key: 'deviceId',
    label: 'Device ID',
    minLength: 8,
    maxLength: 128,
  },
  {
    key: 'publicKeyId',
    label: 'Public key ID',
    minLength: 36,
    maxLength: 36,
    pattern: PUBLIC_KEY_ID_PATTERN,
    patternMessage: 'Public key ID format is invalid',
  },
]);

const twoFaVerifyFields = defineFields<TwoFaVerifyRequest>()([
  {
    key: 'challengeId',
    label: 'Challenge ID',
    minLength: 36,
    maxLength: 36,
    pattern: UUID_PATTERN,
    patternMessage: 'Challenge ID format is invalid',
  },
  {
    key: 'deviceId',
    label: 'Device ID',
    minLength: 8,
    maxLength: 128,
  },
  {
    key: 'signature',
    label: 'Signature',
    minLength: 32,
    maxLength: 4096,
    pattern: BASE64URL_PATTERN,
    patternMessage: 'Signature must be base64url encoded',
    normalize: false,
  },
  {
    key: 'publicKeyId',
    label: 'Public key ID',
    minLength: 36,
    maxLength: 36,
    pattern: PUBLIC_KEY_ID_PATTERN,
    patternMessage: 'Public key ID format is invalid',
  },
]);

const resetMPINDeviceFields = defineFields<ResetMPINDeviceRequest>()([
  {
    key: 'publicKey',
    label: 'Public key',
    minLength: 64,
    maxLength: 2048,
    pattern: PUBLIC_KEY_PATTERN,
    patternMessage: 'Public key must be a PEM encoded public key',
    normalize: false,
  },
]);

const enableBiometricFields = defineFields<EnableBiometricRequest>()([
  {
    key: 'publicKeyId',
    label: 'Public key ID',
    minLength: 36,
    maxLength: 36,
    pattern: PUBLIC_KEY_ID_PATTERN,
    patternMessage: 'Public key ID format is invalid',
  },
]);

const createUserFields = defineFields<CreateUserRequest>()([
  {
    key: 'mobileNumber',
    label: 'Mobile number',
    minLength: 10,
    maxLength: 15,
    pattern: MOBILE_NUMBER_PATTERN,
    patternMessage: 'Mobile number must contain 10 to 15 digits and may start with +',
  },
]);

function validateMobileHeaders(request: Request, response: Response, next: NextFunction): void {
  const deviceId = request.header(DEVICE_ID_HEADER_NAME)?.trim();
  const deviceType = request.header(DEVICE_TYPE_HEADER_NAME)?.trim().toLowerCase();
  const deviceModel = request.header(DEVICE_MODEL_HEADER_NAME)?.trim();
  const osVersion = request.header(DEVICE_OS_VERSION_HEADER_NAME)?.trim();
  const appVersion = request.header(APP_VERSION_HEADER_NAME)?.trim();

  if (!deviceId) {
    buildBadRequest(response, 'x-device-id header is required');
    return;
  }

  if (!deviceType || !Object.values(MobileDeviceType).includes(deviceType as MobileDeviceType)) {
    buildBadRequest(response, 'x-device-type header must be android or ios');
    return;
  }

  if (!deviceModel || !DEVICE_MODEL_PATTERN.test(deviceModel)) {
    buildBadRequest(response, 'x-device-model header is invalid');
    return;
  }

  if (!osVersion || !DEVICE_OS_VERSION_PATTERN.test(osVersion)) {
    buildBadRequest(response, 'x-os-version header is invalid');
    return;
  }

  if (!appVersion || !APP_VERSION_PATTERN.test(appVersion)) {
    buildBadRequest(response, 'x-app-version header is invalid');
    return;
  }

  request.headers[DEVICE_ID_HEADER_NAME] = deviceId;
  request.headers[DEVICE_TYPE_HEADER_NAME] = deviceType;
  request.headers[DEVICE_MODEL_HEADER_NAME] = deviceModel;
  request.headers[DEVICE_OS_VERSION_HEADER_NAME] = osVersion;
  request.headers[APP_VERSION_HEADER_NAME] = appVersion;
  next();
}

function validateOptionalMPINAlgorithm(request: Request, response: Response, next: NextFunction): void {
  if (!isObjectBody(request.body)) {
    buildBadRequest(response, 'Request body must be a valid JSON object');
    return;
  }

  const keyAlgorithm = request.body.keyAlgorithm;
  if (keyAlgorithm !== undefined && !Object.values(DeviceKeyAlgorithm).includes(keyAlgorithm as DeviceKeyAlgorithm)) {
    buildBadRequest(response, 'keyAlgorithm must be ed25519 or rsa-2048');
    return;
  }

  next();
}

function validateRevokeMPINDeviceBody(request: Request, response: Response, next: NextFunction): void {
  if (request.body === undefined || request.body === null || request.body === '') {
    request.body = {};
  }

  if (!isObjectBody(request.body)) {
    buildBadRequest(response, 'Request body must be a valid JSON object');
    return;
  }

  const body = request.body as RevokeMPINDeviceRequest;
  if (body.publicKeyId !== undefined) {
    if (typeof body.publicKeyId !== 'string' || !PUBLIC_KEY_ID_PATTERN.test(body.publicKeyId.trim())) {
      buildBadRequest(response, 'Public key ID format is invalid');
      return;
    }
    body.publicKeyId = body.publicKeyId.trim();
  }

  if (body.revokeAllSessions !== undefined && typeof body.revokeAllSessions !== 'boolean') {
    buildBadRequest(response, 'revokeAllSessions must be a boolean');
    return;
  }

  next();
}

export const validateSendOTPRequest = createBodyValidator<SendOTPRequest>(sendOTPFields);
export const validateRequestId = createBodyValidator<ResendLoginOTPRequest>(resendLoginOTPFields);
export const validateVerifyLoginOTPRequest = createBodyValidator<VerifyLoginOTPRequest>(verifyLoginOTPFields);
export const validateRefreshTokenRequest = createBodyValidator<RefreshTokenRequest>(refreshTokenFields);
export const validateRegisterMPINDeviceRequest = composeValidators(
  createBodyValidator<RegisterMPINDeviceRequest>(registerMPINDeviceFields),
  validateOptionalMPINAlgorithm
);
export const validateChallengeRequest = createBodyValidator<TwoFaChallengeRequest>(twoFaChallengeFields);
export const validateAuthVerifyRequest = createBodyValidator<TwoFaVerifyRequest>(twoFaVerifyFields);
export const validateEnableBiometricRequest = createBodyValidator<EnableBiometricRequest>(enableBiometricFields);
export const validateResetMPINDeviceRequest = composeValidators(
  createBodyValidator<ResetMPINDeviceRequest>(resetMPINDeviceFields),
  validateOptionalMPINAlgorithm
);
export const validateRevokeMPINDeviceRequest = validateRevokeMPINDeviceBody;
export const validateCreateUserRequest = createBodyValidator<CreateUserRequest>(createUserFields);
export const validateMobileDeviceHeaders = validateMobileHeaders;
