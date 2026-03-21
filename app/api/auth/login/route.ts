export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { loginSchema } from '@/lib/security/validation';
import { sanitizeEmail } from '@/lib/security/sanitize';
import { errorResponses } from '@/lib/security/auth';

// Track failed login attempts (in production, use Redis)
const failedAttempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

function checkLockout(email: string): boolean {
  const attempt = failedAttempts.get(email);
  if (!attempt) return false;
  
  if (Date.now() - attempt.lastAttempt > LOCKOUT_DURATION) {
    failedAttempts.delete(email);
    return false;
  }
  
  return attempt.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailedAttempt(email: string): void {
  const attempt = failedAttempts.get(email);
  if (!attempt) {
    failedAttempts.set(email, { count: 1, lastAttempt: Date.now() });
  } else {
    attempt.count++;
    attempt.lastAttempt = Date.now();
  }
}

function clearFailedAttempts(email: string): void {
  failedAttempts.delete(email);
}

export async function POST(request: Request) {
  try {
    // Parse request body
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponses.badRequest('Invalid JSON body');
    }

    // Validate input
    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      return errorResponses.validationError(
        validation.error.flatten().fieldErrors as Record<string, string[]>
      );
    }

    const { email, password } = validation.data;
    const sanitizedEmail = sanitizeEmail(email);

    // Check for lockout
    if (checkLockout(sanitizedEmail)) {
      return NextResponse.json(
        { error: 'Account temporarily locked. Please try again later.' },
        { status: 429 }
      );
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: sanitizedEmail },
    });

    if (!user) {
      // Use constant time to prevent timing attacks
      await bcrypt.compare(password, '$2a$12$dummyhashtopreventtimingattacks');
      recordFailedAttempt(sanitizedEmail);
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      recordFailedAttempt(sanitizedEmail);
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Clear failed attempts on successful login
    clearFailedAttempts(sanitizedEmail);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return errorResponses.internalError();
  }
}
