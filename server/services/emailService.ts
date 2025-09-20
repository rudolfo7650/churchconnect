// Email service using SendGrid integration
// Reference: blueprint:javascript_sendgrid
import { MailService } from '@sendgrid/mail';

// Check if email service is configured
const isEmailEnabled = !!process.env.SENDGRID_API_KEY && process.env.SENDGRID_API_KEY.startsWith('SG.');

let mailService: MailService | null = null;

if (isEmailEnabled) {
  mailService = new MailService();
  mailService.setApiKey(process.env.SENDGRID_API_KEY!);
  console.log('Email service enabled with SendGrid');
} else {
  console.warn('Email service disabled: SENDGRID_API_KEY not properly configured');
}

interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  if (!isEmailEnabled || !mailService) {
    console.log(`Email service disabled, would have sent email to ${params.to}: ${params.subject}`);
    return false;
  }

  try {
    await mailService.send({
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text || '',
      html: params.html || '',
    });
    console.log(`Email sent successfully to ${params.to}`);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

// Email templates for common use cases
export const emailTemplates = {
  eventTicketConfirmation: (attendeeName: string, eventTitle: string, qrCode: string) => ({
    subject: `Ticket Confirmation: ${eventTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Event Ticket Confirmation</h2>
        <p>Dear ${attendeeName},</p>
        <p>Your ticket for <strong>${eventTitle}</strong> has been confirmed!</p>
        <div style="margin: 20px 0; padding: 20px; background-color: #f5f5f5; border-radius: 8px;">
          <p><strong>QR Code for Entry:</strong></p>
          <img src="data:image/png;base64,${qrCode}" alt="QR Code" style="max-width: 200px;" />
        </div>
        <p>Please present this QR code at the event entrance.</p>
        <p>Thank you for your registration!</p>
        <hr>
        <p style="font-size: 12px; color: #666;">Church Connect - Connecting Faith Communities</p>
      </div>
    `,
    text: `Dear ${attendeeName}, your ticket for ${eventTitle} has been confirmed! Please save this email and present the QR code at the event entrance.`
  }),

  donationReceipt: (donorName: string, amount: number, churchName: string, transactionId: string) => ({
    subject: `Donation Receipt - $${amount.toFixed(2)}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Donation Receipt</h2>
        <p>Dear ${donorName},</p>
        <p>Thank you for your generous donation to ${churchName}!</p>
        <div style="margin: 20px 0; padding: 20px; background-color: #f5f5f5; border-radius: 8px;">
          <p><strong>Donation Amount:</strong> $${amount.toFixed(2)}</p>
          <p><strong>Transaction ID:</strong> ${transactionId}</p>
          <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        <p>This email serves as your receipt for tax purposes.</p>
        <p>May God bless you for your generosity!</p>
        <hr>
        <p style="font-size: 12px; color: #666;">Church Connect - Connecting Faith Communities</p>
      </div>
    `,
    text: `Thank you for your donation of $${amount.toFixed(2)} to ${churchName}. Transaction ID: ${transactionId}. This email serves as your receipt.`
  }),

  welcomeEmail: (userName: string, churchName: string) => ({
    subject: `Welcome to ${churchName} - Church Connect`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Welcome to Church Connect!</h2>
        <p>Dear ${userName},</p>
        <p>Welcome to ${churchName}'s community on Church Connect!</p>
        <p>You now have access to:</p>
        <ul>
          <li>Upcoming events and registration</li>
          <li>Prayer requests and community support</li>
          <li>Church announcements</li>
          <li>Community messaging</li>
          <li>Church shop and donations</li>
        </ul>
        <p>We're excited to have you as part of our digital community!</p>
        <p>Blessings,<br>The ${churchName} Team</p>
        <hr>
        <p style="font-size: 12px; color: #666;">Church Connect - Connecting Faith Communities</p>
      </div>
    `,
    text: `Welcome to ${churchName} on Church Connect! You now have access to events, prayer requests, announcements, messaging, and more.`
  }),

  paymentReminder: (churchName: string, planName: string, amount: string, dueDate: string, planInterval: string) => ({
    subject: `Payment Reminder: ${churchName} Subscription Due`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px;">
          Church Subscription Payment Reminder
        </h2>
        
        <p>Dear Church Administrator,</p>
        
        <p>This is a friendly reminder that your church subscription payment is due.</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #374151;">Subscription Details:</h3>
          <ul style="list-style: none; padding: 0;">
            <li><strong>Church:</strong> ${churchName}</li>
            <li><strong>Plan:</strong> ${planName}</li>
            <li><strong>Amount:</strong> $${amount}/${planInterval}</li>
            <li><strong>Due Date:</strong> ${dueDate}</li>
          </ul>
        </div>
        
        <p>Please ensure your payment is processed to avoid any interruption to your church management services.</p>
        
        <div style="margin: 30px 0; padding: 15px; background-color: #eff6ff; border-left: 4px solid #2563eb;">
          <p style="margin: 0;"><strong>Need assistance?</strong> Please contact our support team if you have any questions about your subscription or payment.</p>
        </div>
        
        <p>Thank you for using our church management platform.</p>
        
        <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
          Best regards,<br>
          Church Management Platform Team
        </p>
      </div>
    `,
    text: `Church Subscription Payment Reminder

Dear Church Administrator,

This is a friendly reminder that your church subscription payment is due.

Subscription Details:
- Church: ${churchName}
- Plan: ${planName} 
- Amount: $${amount}/${planInterval}
- Due Date: ${dueDate}

Please ensure your payment is processed to avoid any interruption to your church management services.

Thank you for using our church management platform.

Best regards,
Church Management Platform Team`
  })
};

// Helper function to send welcome email
export async function sendWelcomeEmail(userEmail: string, userName: string, churchName: string, fromEmail: string = 'noreply@churchconnect.com'): Promise<boolean> {
  const template = emailTemplates.welcomeEmail(userName, churchName);
  return sendEmail({
    to: userEmail,
    from: fromEmail,
    subject: template.subject,
    html: template.html,
    text: template.text
  });
}

// Helper function to send ticket confirmation
export async function sendTicketConfirmation(userEmail: string, attendeeName: string, eventTitle: string, qrCode: string, fromEmail: string = 'noreply@churchconnect.com'): Promise<boolean> {
  const template = emailTemplates.eventTicketConfirmation(attendeeName, eventTitle, qrCode);
  return sendEmail({
    to: userEmail,
    from: fromEmail,
    subject: template.subject,
    html: template.html,
    text: template.text
  });
}

// Helper function to send donation receipt
export async function sendDonationReceipt(userEmail: string, donorName: string, amount: number, churchName: string, transactionId: string, fromEmail: string = 'noreply@churchconnect.com'): Promise<boolean> {
  const template = emailTemplates.donationReceipt(donorName, amount, churchName, transactionId);
  return sendEmail({
    to: userEmail,
    from: fromEmail,
    subject: template.subject,
    html: template.html,
    text: template.text
  });
}

// Helper function to send payment reminder
export async function sendPaymentReminderEmail(
  churchAdminEmail: string,
  churchName: string,
  planName: string,
  amount: string,
  dueDate: string,
  planInterval: string,
  fromEmail: string = 'noreply@churchconnect.com'
): Promise<boolean> {
  const template = emailTemplates.paymentReminder(churchName, planName, amount, dueDate, planInterval);
  return sendEmail({
    to: churchAdminEmail,
    from: fromEmail,
    subject: template.subject,
    html: template.html,
    text: template.text
  });
}