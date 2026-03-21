export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { signupSchema } from '@/lib/security/validation';
import { sanitizeString, sanitizeEmail } from '@/lib/security/sanitize';
import { errorResponses } from '@/lib/security/auth';
import { sendWelcomeEmail } from '@/lib/email';

export async function POST(request: Request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponses.badRequest('Invalid JSON body');
    }

    const validation = signupSchema.safeParse(body);
    if (!validation.success) {
      return errorResponses.validationError(
        validation.error.flatten().fieldErrors as Record<string, string[]>
      );
    }

    const { email, password, name } = validation.data;

    const sanitizedEmail = sanitizeEmail(email);
    const sanitizedName = sanitizeString(name);

    const existingUser = await prisma.user.findUnique({
      where: { email: sanitizedEmail },
    });

    if (existingUser) {
      return errorResponses.badRequest('User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email: sanitizedEmail,
        password: hashedPassword,
        name: sanitizedName,
      },
    });

    // Auto-create a default workspace for the new user
    const workspaceName = `${sanitizedName}'s Workspace`;
    const slug = sanitizedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') + '-' + user.id.slice(-6);
    await prisma.workspace.create({
      data: {
        name: workspaceName,
        slug,
        ownerId: user.id,
        members: { create: { userId: user.id, role: 'owner' } },
      },
    });

    // Generate a 24-hour password reset token so the welcome email contains a ready-to-use "set your password" link
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: resetToken,
        expiresAt,
      },
    });

    const baseUrl = process.env.NEXTAUTH_URL || 'https://reveal-iq.h-networks.space';
    const resetLink = `${baseUrl}/reset-password?token=${resetToken}`;

    // Send welcome email with reset link (non-blocking — never fails the signup response)
    sendWelcomeEmail(user.id, sanitizedEmail, sanitizedName, resetLink).catch((err) =>
      console.error('Welcome email error:', err)
    );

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
    return errorResponses.internalError();
  }
}
