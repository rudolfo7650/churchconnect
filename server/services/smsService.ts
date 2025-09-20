import twilio, { type Twilio } from 'twilio';

interface SmsConfig {
  accountSid: string;
  authToken: string;
  phoneNumber: string;
}

class SmsService {
  private client: Twilio | null = null;
  private phoneNumber: string | null = null;
  private isConfigured: boolean = false;

  constructor() {
    this.initializeService();
  }

  private initializeService(): void {
    try {
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;
      const phoneNumber = process.env.TWILIO_PHONE_NUMBER;

      if (!accountSid || !authToken || !phoneNumber) {
        console.warn('SMS service disabled: Twilio credentials not properly configured');
        return;
      }

      this.client = twilio(accountSid, authToken);
      this.phoneNumber = phoneNumber;
      this.isConfigured = true;
      console.log('✅ SMS service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize SMS service:', error);
    }
  }

  public async sendSms(to: string, message: string): Promise<boolean> {
    if (!this.isConfigured || !this.client || !this.phoneNumber) {
      console.error('SMS service not configured');
      return false;
    }

    try {
      const result = await this.client.messages.create({
        body: message,
        from: this.phoneNumber,
        to: to
      });

      console.log(`SMS sent successfully. SID: ${result.sid}`);
      return true;
    } catch (error) {
      console.error('Failed to send SMS:', error);
      return false;
    }
  }

  public isServiceConfigured(): boolean {
    return this.isConfigured;
  }
}

const smsService = new SmsService();

export async function sendPaymentReminderSms(
  phoneNumber: string,
  churchName: string,
  planName: string,
  amount: string,
  dueDate: string,
  billingInterval: string
): Promise<boolean> {
  const message = `Payment Reminder: ${churchName} subscription (${planName}) for $${amount} is due ${dueDate}. Please ensure payment is processed to maintain service. Contact support if needed.`;
  
  return await smsService.sendSms(phoneNumber, message);
}

export { smsService };