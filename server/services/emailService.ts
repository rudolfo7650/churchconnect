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