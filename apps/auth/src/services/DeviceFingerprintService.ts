import crypto from 'crypto';
import { Request } from 'express';
import { Service } from 'typedi';
import {
  APP_VERSION_HEADER_NAME,
  DEVICE_FINGERPRINT_SALT,
  DEVICE_ID_HEADER_NAME,
  DEVICE_MODEL_HEADER_NAME,
  DEVICE_OS_VERSION_HEADER_NAME,
  DEVICE_TYPE_HEADER_NAME,
} from '../constants/AppConstants';
import { MobileDeviceMetadata, MobileDeviceType } from '../interfaces/AuthModel';
import { RequestContextMeta } from '../interfaces/SessionModel';

@Service()
export class DeviceFingerprintService {
  createFromHeaders(request: Request): RequestContextMeta {
    const device = this.normalizeDeviceMetadata({
      deviceID: this.readRequiredHeader(request, DEVICE_ID_HEADER_NAME),
      deviceType: this.readRequiredHeader(request, DEVICE_TYPE_HEADER_NAME) as MobileDeviceType,
      deviceModel: this.readRequiredHeader(request, DEVICE_MODEL_HEADER_NAME),
      osVersion: this.readRequiredHeader(request, DEVICE_OS_VERSION_HEADER_NAME),
      appVersion: this.readRequiredHeader(request, APP_VERSION_HEADER_NAME),
    });

    return {
      ...device,
      ipAddress: request.ip,
      userAgent: request.get('user-agent') ?? undefined,
      deviceFingerprintHash: this.hashDeviceFingerprint(device),
    };
  }

  hashDeviceFingerprint(device: MobileDeviceMetadata): string {
    const normalized = this.normalizeDeviceMetadata(device);
    const payload = [normalized.deviceType, normalized.deviceID, normalized.deviceModel, normalized.osVersion].join('|');

    return crypto.createHmac('sha256', DEVICE_FINGERPRINT_SALT).update(payload).digest('hex');
  }

  matchesFingerprint(expectedFingerprintHash: string, context: RequestContextMeta): boolean {
    return crypto.timingSafeEqual(Buffer.from(expectedFingerprintHash), Buffer.from(context.deviceFingerprintHash));
  }

  private normalizeDeviceMetadata(device: MobileDeviceMetadata): MobileDeviceMetadata {
    return {
      deviceID: device.deviceID?.trim(),
      deviceType: device.deviceType?.trim().toLowerCase() as MobileDeviceType,
      deviceModel: device.deviceModel?.trim().toLowerCase(),
      osVersion: device.osVersion?.trim().toLowerCase(),
      appVersion: device.appVersion?.trim(),
    };
  }

  private readRequiredHeader(request: Request, headerName: string): string {
    const value = request.header(headerName);
    if (!value || !value.trim()) {
      throw new Error(`${headerName} header is required`);
    }
    return value.trim();
  }
}
