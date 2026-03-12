import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'node267-eu.n0c.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASSWORD || '',
  },
  tls: { rejectUnauthorized: false },
});

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    await transporter.sendMail({
      from: `"RevealIQ" <${process.env.SMTP_USER || 'admin@reveal-iq.h-networks.space'}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}

function emailTemplate(title: string, body: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f4f4f7}
.container{max-width:600px;margin:0 auto;background:#fff}
.header{background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:32px 24px;text-align:center}
.header h1{color:#fff;margin:0;font-size:24px}
.body{padding:32px 24px}
.body h2{color:#1e293b;margin:0 0 16px}
.body p{color:#475569;line-height:1.6;margin:0 0 16px}
.btn{display:inline-block;background:#6366f1;color:#fff!important;text-decoration:none;padding:12px 32px;border-radius:8px;font-weight:600;margin:16px 0}
.footer{padding:24px;text-align:center;color:#94a3b8;font-size:12px;border-top:1px solid #e2e8f0}
.metric{background:#f8fafc;border-radius:8px;padding:16px;margin:8px 0;border-left:4px solid #6366f1}
.metric strong{color:#1e293b}
</style></head><body><div class="container">
<div class="header"><h1>${title}</h1></div>
<div class="body">${body}</div>
<div class="footer"><p>RevealIQ - Revenue Intelligence Platform<br>Powered by H-Networks Solutions</p></div>
</div></body></html>`;
}

export async function sendFollowUpReminder(to: string, dealName: string, contactName: string, daysOverdue: number): Promise<boolean> {
  const subject = `Follow-up Reminder: ${dealName}`;
  const html = emailTemplate('Follow-up Reminder', `
    <h2>Time to follow up!</h2>
    <div class="metric"><strong>${dealName}</strong><br>Contact: ${contactName}<br>${daysOverdue > 0 ? `Overdue by ${daysOverdue} day(s)` : 'Due today'}</div>
    <p>Don't let this opportunity slip away. Reach out to your contact to keep the deal moving forward.</p>
    <a href="${process.env.NEXTAUTH_URL || 'https://reveal-iq.h-networks.space'}/pipeline" class="btn">View Pipeline</a>
  `);
  return sendEmail({ to, subject, html });
}

export async function sendDealStageChange(to: string, dealName: string, oldStage: string, newStage: string, value: string): Promise<boolean> {
  const subject = `Deal Updated: ${dealName} → ${newStage}`;
  const html = emailTemplate('Deal Stage Updated', `
    <h2>Deal stage changed</h2>
    <div class="metric"><strong>${dealName}</strong><br>Value: ${value}<br>${oldStage} → ${newStage}</div>
    <p>Your deal has progressed to the next stage. Keep up the momentum!</p>
    <a href="${process.env.NEXTAUTH_URL || 'https://reveal-iq.h-networks.space'}/pipeline" class="btn">View Deal</a>
  `);
  return sendEmail({ to, subject, html });
}

export async function sendPaymentConfirmation(to: string, amount: string, plan: string, currency: string): Promise<boolean> {
  const subject = `Payment Confirmed - ${plan} Plan`;
  const html = emailTemplate('Payment Confirmed', `
    <h2>Thank you for your payment!</h2>
    <div class="metric"><strong>${plan} Plan</strong><br>Amount: ${amount} ${currency}</div>
    <p>Your subscription has been activated. You now have access to all ${plan} features.</p>
    <a href="${process.env.NEXTAUTH_URL || 'https://reveal-iq.h-networks.space'}/billing" class="btn">View Subscription</a>
  `);
  return sendEmail({ to, subject, html });
}

export async function sendWelcomeEmail(to: string, name: string): Promise<boolean> {
  const subject = 'Welcome to RevealIQ!';
  const html = emailTemplate('Welcome to RevealIQ', `
    <h2>Welcome aboard, ${name}!</h2>
    <p>You've just joined the most intelligent revenue platform. Here's how to get started:</p>
    <div class="metric"><strong>Step 1:</strong> Add your first contacts and organizations</div>
    <div class="metric"><strong>Step 2:</strong> Create deals in your pipeline</div>
    <div class="metric"><strong>Step 3:</strong> Set your monthly revenue goals</div>
    <div class="metric"><strong>Step 4:</strong> Track follow-ups and close more deals</div>
    <a href="${process.env.NEXTAUTH_URL || 'https://reveal-iq.h-networks.space'}/dashboard" class="btn">Go to Dashboard</a>
  `);
  return sendEmail({ to, subject, html });
}

export async function sendWeeklyDigest(to: string, name: string, stats: { dealsWon: number; revenue: number; followups: number; newContacts: number }): Promise<boolean> {
  const subject = 'Your Weekly RevealIQ Digest';
  const html = emailTemplate('Weekly Digest', `
    <h2>Hi ${name}, here's your weekly summary</h2>
    <div class="metric"><strong>Deals Won:</strong> ${stats.dealsWon}</div>
    <div class="metric"><strong>Revenue:</strong> $${stats.revenue.toLocaleString()}</div>
    <div class="metric"><strong>Pending Follow-ups:</strong> ${stats.followups}</div>
    <div class="metric"><strong>New Contacts:</strong> ${stats.newContacts}</div>
    <a href="${process.env.NEXTAUTH_URL || 'https://reveal-iq.h-networks.space'}/dashboard" class="btn">View Dashboard</a>
  `);
  return sendEmail({ to, subject, html });
}