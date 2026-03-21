export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import { sendEmail } from '@/lib/email';

async function sendPasswordResetEmail(email: string, name: string, resetLink: string) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .header h1 { color: white; margin: 0; font-size: 24px; }
        .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
        .warning { background: #fef3c7; padding: 15px; border-radius: 8px; margin-top: 20px; color: #92400e; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header"><h1>RevealIQ</h1></div>
        <div class="content">
          <h2>Reset Your Password</h2>
          <p>Hi ${name || 'there'},</p>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <p style="text-align: center;">
            <a href="${resetLink}" class="button">Reset Password</a>
          </p>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #6366f1;">${resetLink}</p>
          <div class="warning">
            <strong>⚠️ Important:</strong> This link expires in 1 hour. If you didn't request this, ignore this email.
          </div>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} RevealIQ. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({ to: email, subject: 'Reset Your RevealIQ Password', html: htmlContent });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body?.email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const email = body.email.toLowerCase().trim();
    console.log(`[ForgotPassword] Request received for: ${email}`);

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      console.warn(`[ForgotPassword] No account found for: ${email} — silent success returned`);
      return NextResponse.json({ success: true });
    }

    console.log(`[ForgotPassword] User found: ${user.id} (${user.email})`);

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await prisma.passwordResetToken.create({ data: { userId: user.id, token, expiresAt } });

    const baseUrl = process.env.NEXTAUTH_URL || 'https://reveal-iq.h-networks.space';
    const resetLink = `${baseUrl}/reset-password?token=${token}`;

    console.log(`[ForgotPassword] Token created, sending email to: ${email}`);
    const sent = await sendPasswordResetEmail(email, user.name, resetLink);
    console.log(`[ForgotPassword] Email dispatch result for ${email}: ${sent ? 'SUCCESS' : 'FAILED'}`);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[ForgotPassword] Unhandled error:', error?.message, error?.stack);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
