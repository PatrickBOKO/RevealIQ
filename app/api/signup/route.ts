export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

async function sendWelcomeEmail(email: string, name: string) {
  try {
    const appUrl = process.env.NEXTAUTH_URL || '';
    const appName = 'RevealIQ';

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 40px 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to RevealIQ!</h1>
        </div>
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">Hi ${name},</p>
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">Welcome to RevealIQ - your new Revenue Intelligence Platform!</p>
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">With RevealIQ, you can:</p>
          <ul style="color: #374151; font-size: 16px; line-height: 1.8;">
            <li>Track and manage your sales pipeline</li>
            <li>Get accurate revenue forecasts</li>
            <li>Never miss a follow-up opportunity</li>
            <li>Import your existing data via CSV</li>
          </ul>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${appUrl}" style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Go to Dashboard</a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">If you have any questions, just reply to this email.</p>
        </div>
      </div>
    `;

    await fetch('https://medici-holding.abacus.ai/api/sendNotificationEmail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deployment_token: process.env.ABACUSAI_API_KEY,
        app_id: process.env.WEB_APP_ID,
        notification_id: process.env.NOTIF_ID_WELCOME_EMAIL,
        subject: `Welcome to RevealIQ, ${name}!`,
        body: htmlBody,
        is_html: true,
        recipient_email: email,
        sender_alias: appName,
      }),
    });
  } catch (error) {
    console.error('Failed to send welcome email:', error);
  }
}

export async function POST(request: Request) {
  try {
    const { email, password, name } = await request.json();

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'Email, password, and name are required' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    // Send welcome email
    sendWelcomeEmail(email, name);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}