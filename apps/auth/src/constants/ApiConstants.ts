export const NOTIFICATION_SERVICE = {
  BASE_URL: process.env.NOTIFICATION_SERVICE_URL || 'https://fintech-notification-api-in-stg.int.zoworld.app',
  API_TOKEN: process.env.NOTIFICATION_SERVICE_API_TOKEN || 'local-api-token',
  REQUEST_TIMEOUT_MS: 5000,
  END_POINTS: {
    SEND_OTP: '/otps/send',
    VERIFY_OTP: '/otps/validate',
  },
};
