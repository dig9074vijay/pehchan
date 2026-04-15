import { Service } from 'typedi';

@Service()
export class NotificationClient {
  /**
   * Mock email sending
   */
  async sendEmail(to: string, subject: string, _body: string, _html?: string): Promise<{ success: boolean; messageId?: string }> {
    console.log('[NotificationClient] Sending email to:', to, 'subject:', subject);

    return {
      success: true,
      messageId: `MSG_${Date.now()}`,
    };
  }

  /**
   * Mock SMS sending
   */
  async sendSMS(mobile: string, _message: string): Promise<{ success: boolean; messageId?: string }> {
    console.log('[NotificationClient] Sending SMS to:', mobile);

    return {
      success: true,
      messageId: `SMS_${Date.now()}`,
    };
  }

  /**
   * Send in-app notification
   */
  async sendNotification(applicationId: string, message: string): Promise<{ success: boolean; messageId?: string }> {
    console.log('[NotificationClient] Sending notification:', { applicationId, message });

    return {
      success: true,
      messageId: `NOTIF_${Date.now()}`,
    };
  }
}
