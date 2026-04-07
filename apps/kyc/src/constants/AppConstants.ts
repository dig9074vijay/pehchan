export const PRODUCTION = 'production';
export const DEVELOPMENT = 'development';
export const nodeEnv = process.env.NODE_ENV;
export const SIGNUP_FLOW = 'signup';
export const LOGIN_FLOW = 'login';

export const OTP_CHANNELS: { [key: string]: 'sms' | 'email' } = {
  SMS: 'sms',
  EMAIL: 'email',
};
