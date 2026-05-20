import axios, { AxiosError, AxiosInstance } from 'axios';
import { Service } from 'typedi';
import {
  NotificationChannel,
  NotificationErrorApiResponse,
  NotificationErrorType,
  SendOtpApiResponse,
  SendOtpPayload,
  SendOtpResult,
  VerifyOtpApiResponse,
  VerifyOtpPayload,
  VerifyOtpResult,
} from '../interfaces/NotificationModel';
import { NOTIFICATION_SERVICE } from '../constants/ApiConstants';

@Service()
export class NotificationService {
  private readonly httpClient: AxiosInstance;

  constructor() {
    this.httpClient = axios.create({
      baseURL: NOTIFICATION_SERVICE.BASE_URL,
      headers: {
        'Content-Type': 'application/json',
        'api-token': NOTIFICATION_SERVICE.API_TOKEN,
      },
      timeout: NOTIFICATION_SERVICE.REQUEST_TIMEOUT_MS,
    });
  }

  async sendOtp(phone: string, requestId: string, channel: NotificationChannel = NotificationChannel.SMS): Promise<SendOtpResult> {
    const payload: SendOtpPayload = {
      namespace: process.env.NOTIFICATION_SERVICE_NAMESPACE ?? 'auth',
      id: requestId,
      to: `+91${phone}`,
      channel,
      template: process.env.NOTIFICATION_OTP_TEMPLATE ?? 'LOGIN',
      templateVars: {
        appName: process.env.APP_NAME ?? 'App',
      },
    };

    try {
      const { data } = await this.httpClient.post<SendOtpApiResponse>(NOTIFICATION_SERVICE.END_POINTS.SEND_OTP, payload);

      return {
        success: true,
        otpId: data.data.otpId,
        message: data.message,
      };
    } catch (error) {
      return this.handleSendOtpError(error);
    }
  }

  async verifyOtp(requestId: string, otp: string): Promise<VerifyOtpResult> {
    const payload: VerifyOtpPayload = {
      namespace: process.env.NOTIFICATION_SERVICE_NAMESPACE ?? 'auth',
      id: requestId,
      otp,
    };

    try {
      const { data } = await this.httpClient.post<VerifyOtpApiResponse>(NOTIFICATION_SERVICE.END_POINTS.VERIFY_OTP, payload);

      return {
        success: data.data.valid,
        metadata: data.data.metadata,
        message: data.message,
      };
    } catch (error) {
      return this.handleVerifyOtpError(error);
    }
  }

  // ─── Private helpers ───────────────────────────────────────────────────────

  private handleSendOtpError(error: unknown): SendOtpResult {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<NotificationErrorApiResponse>;
      const status = axiosError.response?.status;
      const message = axiosError.response?.data?.message;

      if (status === 401) {
        return {
          success: false,
          errorType: NotificationErrorType.INVALID_TOKEN,
          message: message ?? 'Invalid API token',
        };
      }
    }

    console.error('[NotificationService] sendOtp unexpected error:', error);
    return {
      success: false,
      errorType: NotificationErrorType.SERVICE_ERROR,
      message: 'Notification service unavailable',
    };
  }

  private handleVerifyOtpError(error: unknown): VerifyOtpResult {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<NotificationErrorApiResponse>;
      const status = axiosError.response?.status;
      const message = axiosError.response?.data?.message;

      if (status === 400) {
        return {
          success: false,
          errorType: NotificationErrorType.INVALID_OTP,
          message: message ?? 'Invalid OTP',
        };
      }

      if (status === 410) {
        return {
          success: false,
          errorType: NotificationErrorType.EXPIRED_OTP,
          message: message ?? 'OTP has expired',
        };
      }

      if (status === 429) {
        return {
          success: false,
          errorType: NotificationErrorType.MAX_ATTEMPTS_EXCEEDED,
          message: message ?? 'Maximum invalid attempts exceeded',
        };
      }
    }

    console.error('[NotificationService] verifyOtp unexpected error:', error);
    return {
      success: false,
      errorType: NotificationErrorType.SERVICE_ERROR,
      message: 'Notification service unavailable',
    };
  }
}
