import nodemailer from 'nodemailer';
import { prisma } from './prisma';

// Email configuration from environment
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  requireTLS: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
      console.error('[Email] SMTP credentials not configured — SMTP_USER or SMTP_PASSWORD missing');
      return false;
    }

    const info = await transporter.sendMail({
      from: `"RevealIQ CRM" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    console.log(`[Email] Sent to ${options.to} | subject: "${options.subject}" | messageId: ${info.messageId} | response: ${info.response}`);
    return true;
  } catch (error: any) {
    console.error(`[Email] Failed to send to ${options.to} | subject: "${options.subject}" | error: ${error?.message} | code: ${error?.code} | response: ${error?.response}`);
    return false;
  }
}

export async function logNotification(
  userId: string,
  type: 'email' | 'whatsapp' | 'push',
  channel: string,
  subject: string,
  message: string,
  status: 'sent' | 'failed' | 'pending' = 'pending',
  metadata?: Record<string, any>
) {
  try {
    await prisma.notificationLog.create({
      data: {
        userId,
        type,
        channel,
        subject,
        message,
        status,
        metadata: metadata || undefined,
      },
    });
  } catch (error) {
    console.error('Error logging notification:', error);
  }
}

// Email Templates
export const emailTemplates = {
  followUpReminder: (data: { userName: string; dealName: string; dueDate: string; dueTime?: string; priority: string }) => ({
    subject: `🔔 Follow-up Reminder: ${data.dealName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background: white; }
          .header { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .card { background: #f9fafb; border-radius: 12px; padding: 20px; margin: 20px 0; }
          .priority-high { border-left: 4px solid #ef4444; }
          .priority-medium { border-left: 4px solid #f59e0b; }
          .priority-low { border-left: 4px solid #22c55e; }
          .btn { display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 20px; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">⏰ Follow-up Reminder</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName},</p>
            <p>This is a reminder for your scheduled follow-up:</p>
            <div class="card priority-${data.priority.toLowerCase()}">
              <h3 style="margin: 0 0 10px 0;">${data.dealName}</h3>
              <p style="margin: 5px 0; color: #6b7280;">
                <strong>Due:</strong> ${data.dueDate}${data.dueTime ? ` at ${data.dueTime}` : ''}
              </p>
              <p style="margin: 5px 0; color: #6b7280;">
                <strong>Priority:</strong> ${data.priority}
              </p>
            </div>
            <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/followups" class="btn">View Follow-ups</a>
          </div>
          <div class="footer">
            <p>RevealIQ CRM - Your Sales Intelligence Platform</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  dealStageChange: (data: { userName: string; dealName: string; oldStage: string; newStage: string; value: string }) => ({
    subject: `📊 Deal Stage Updated: ${data.dealName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background: white; }
          .header { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .stage-change { display: flex; align-items: center; justify-content: center; gap: 20px; padding: 20px; background: #f9fafb; border-radius: 12px; margin: 20px 0; }
          .stage { padding: 10px 20px; border-radius: 8px; font-weight: 600; }
          .stage-old { background: #fee2e2; color: #991b1b; }
          .stage-new { background: #dcfce7; color: #166534; }
          .arrow { font-size: 24px; color: #6b7280; }
          .btn { display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 20px; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">📊 Deal Stage Updated</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName},</p>
            <p>Your deal <strong>${data.dealName}</strong> has moved to a new stage:</p>
            <div class="stage-change">
              <span class="stage stage-old">${data.oldStage}</span>
              <span class="arrow">→</span>
              <span class="stage stage-new">${data.newStage}</span>
            </div>
            <p style="text-align: center; color: #6b7280;">Deal Value: <strong>${data.value}</strong></p>
            <div style="text-align: center;">
              <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/pipeline" class="btn">View Pipeline</a>
            </div>
          </div>
          <div class="footer">
            <p>RevealIQ CRM - Your Sales Intelligence Platform</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  newDeal: (data: { userName: string; dealName: string; value: string; organization?: string }) => ({
    subject: `🎉 New Deal Created: ${data.dealName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background: white; }
          .header { background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .card { background: #f9fafb; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid #22c55e; }
          .btn { display: inline-block; background: #22c55e; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 20px; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">🎉 New Deal Created!</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName},</p>
            <p>A new deal has been added to your pipeline:</p>
            <div class="card">
              <h3 style="margin: 0 0 10px 0;">${data.dealName}</h3>
              <p style="margin: 5px 0; color: #6b7280;"><strong>Value:</strong> ${data.value}</p>
              ${data.organization ? `<p style="margin: 5px 0; color: #6b7280;"><strong>Organization:</strong> ${data.organization}</p>` : ''}
            </div>
            <div style="text-align: center;">
              <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/pipeline" class="btn">View Deal</a>
            </div>
          </div>
          <div class="footer">
            <p>RevealIQ CRM - Your Sales Intelligence Platform</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  subscriptionUpdate: (data: { userName: string; plan: string; status: string; nextBillingDate?: string }) => ({
    subject: `💳 Subscription ${data.status}: ${data.plan}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background: white; }
          .header { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .card { background: #f9fafb; border-radius: 12px; padding: 20px; margin: 20px 0; }
          .status-active { color: #22c55e; }
          .status-cancelled { color: #ef4444; }
          .btn { display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 20px; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">💳 Subscription Update</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName},</p>
            <p>Your subscription has been updated:</p>
            <div class="card">
              <h3 style="margin: 0 0 10px 0;">${data.plan} Plan</h3>
              <p style="margin: 5px 0;">
                <strong>Status:</strong> 
                <span class="status-${data.status === 'active' ? 'active' : 'cancelled'}">${data.status}</span>
              </p>
              ${data.nextBillingDate ? `<p style="margin: 5px 0; color: #6b7280;"><strong>Next Billing:</strong> ${data.nextBillingDate}</p>` : ''}
            </div>
            <div style="text-align: center;">
              <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/billing" class="btn">Manage Subscription</a>
            </div>
          </div>
          <div class="footer">
            <p>RevealIQ CRM - Your Sales Intelligence Platform</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  welcome: (data: { userName: string; email: string; resetLink?: string }) => ({
    subject: `Welcome to RevealIQ CRM — your account is ready`,
    html: `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to RevealIQ</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f3f4f6; }
          .wrapper { padding: 32px 16px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
          .header { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 40px 32px; text-align: center; }
          .header h1 { color: white; margin: 0 0 8px 0; font-size: 28px; letter-spacing: -0.5px; }
          .header p { color: rgba(255,255,255,0.85); margin: 0; font-size: 15px; }
          .content { padding: 36px 32px; }
          .greeting { font-size: 17px; color: #111827; margin-bottom: 12px; }
          .intro { font-size: 15px; color: #374151; line-height: 1.7; margin-bottom: 28px; }
          .features { background: #f9fafb; border-radius: 12px; padding: 20px 24px; margin-bottom: 28px; }
          .feature { display: flex; align-items: flex-start; gap: 14px; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
          .feature:last-child { border-bottom: none; }
          .feature-icon { font-size: 22px; flex-shrink: 0; line-height: 1.4; }
          .feature-text strong { display: block; color: #111827; font-size: 14px; margin-bottom: 2px; }
          .feature-text span { color: #6b7280; font-size: 13px; line-height: 1.5; }
          .cta-primary { display: block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; padding: 15px 28px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 15px; text-align: center; margin-bottom: 16px; }
          .password-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 10px; padding: 18px 20px; margin-bottom: 28px; }
          .password-box h3 { margin: 0 0 8px 0; font-size: 14px; color: #92400e; display: flex; align-items: center; gap: 6px; }
          .password-box p { margin: 0 0 14px 0; font-size: 13px; color: #78350f; line-height: 1.6; }
          .cta-secondary { display: inline-block; background: #f59e0b; color: white; padding: 11px 22px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; }
          .reset-link-text { word-break: break-all; font-size: 12px; color: #6366f1; margin-top: 10px; }
          .footer { background: #f9fafb; border-top: 1px solid #e5e7eb; padding: 20px 32px; text-align: center; }
          .footer p { margin: 4px 0; color: #9ca3af; font-size: 13px; }
          .footer a { color: #6366f1; text-decoration: none; }
        </style>
      </head>
      <body>
        <div class="wrapper">
          <div class="container">
            <div class="header">
              <h1>Welcome to RevealIQ</h1>
              <p>Your Sales Intelligence Platform is ready</p>
            </div>
            <div class="content">
              <p class="greeting">Hi ${data.userName},</p>
              <p class="intro">
                Your RevealIQ account has been successfully created. We're thrilled to have you on board — here's a quick look at what you can do right from the start.
              </p>

              <div class="features">
                <div class="feature">
                  <span class="feature-icon">📊</span>
                  <div class="feature-text">
                    <strong>Pipeline Management</strong>
                    <span>Track every deal from first contact to close with a visual Kanban board and real-time metrics.</span>
                  </div>
                </div>
                <div class="feature">
                  <span class="feature-icon">👥</span>
                  <div class="feature-text">
                    <strong>Contacts &amp; Organisations</strong>
                    <span>Keep all your people and accounts organised in one place, linked to their deals.</span>
                  </div>
                </div>
                <div class="feature">
                  <span class="feature-icon">⏰</span>
                  <div class="feature-text">
                    <strong>Smart Follow-up Reminders</strong>
                    <span>Get email alerts before follow-ups are due so nothing ever slips through the cracks.</span>
                  </div>
                </div>
                <div class="feature">
                  <span class="feature-icon">📥</span>
                  <div class="feature-text">
                    <strong>CSV Import</strong>
                    <span>Bring your existing contacts and deals in with a simple CSV upload — no manual re-entry.</span>
                  </div>
                </div>
              </div>

              <a href="${process.env.NEXTAUTH_URL || 'https://reveal-iq.h-networks.space'}/dashboard" class="cta-primary">Go to your Dashboard &rarr;</a>

              ${data.resetLink ? `
              <div class="password-box">
                <h3>🔐 Set a personal password (recommended)</h3>
                <p>
                  Your account was created with a temporary password. We strongly recommend setting your own secure password right now to protect your data.
                </p>
                <a href="${data.resetLink}" class="cta-secondary">Set My Password</a>
                <p class="reset-link-text">Or copy this link: ${data.resetLink}</p>
                <p style="margin-top:10px; font-size:12px; color:#92400e;">⚠️ This link expires in 24 hours.</p>
              </div>
              ` : ''}

            </div>
            <div class="footer">
              <p>Need help? Reach us at <a href="mailto:support@reveal-iq.h-networks.space">support@reveal-iq.h-networks.space</a></p>
              <p>&copy; ${new Date().getFullYear()} RevealIQ &mdash; All rights reserved.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `,
  }),
};

// Send notification functions
export async function sendFollowUpReminder(
  userId: string,
  email: string,
  userName: string,
  dealName: string,
  dueDate: string,
  dueTime?: string,
  priority: string = 'Medium'
) {
  const template = emailTemplates.followUpReminder({ userName, dealName, dueDate, dueTime, priority });
  const success = await sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
  });
  
  await logNotification(
    userId,
    'email',
    'followup_reminder',
    template.subject,
    `Follow-up reminder for ${dealName}`,
    success ? 'sent' : 'failed'
  );
  
  return success;
}

export async function sendDealStageNotification(
  userId: string,
  email: string,
  userName: string,
  dealName: string,
  oldStage: string,
  newStage: string,
  value: string
) {
  const template = emailTemplates.dealStageChange({ userName, dealName, oldStage, newStage, value });
  const success = await sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
  });
  
  await logNotification(
    userId,
    'email',
    'deal_stage_change',
    template.subject,
    `Deal ${dealName} moved from ${oldStage} to ${newStage}`,
    success ? 'sent' : 'failed'
  );
  
  return success;
}

export async function sendWelcomeEmail(
  userId: string,
  email: string,
  userName: string,
  resetLink?: string
) {
  const template = emailTemplates.welcome({ userName, email, resetLink });
  const success = await sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
  });
  
  await logNotification(
    userId,
    'email',
    'welcome',
    template.subject,
    'Welcome email sent',
    success ? 'sent' : 'failed'
  );
  
  return success;
}
