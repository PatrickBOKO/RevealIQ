export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { 
  requireAdmin, 
  requireSuperAdmin,
  errorResponses,
  isSuperAdmin 
} from '@/lib/security/auth';
import { 
  createUserSchema 
} from '@/lib/security/validation';
import { sanitizeObject } from '@/lib/security/sanitize';

export async function GET() {
  try {
    // Require admin or superAdmin role
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        subscriptions: {
          where: { status: 'active' },
          take: 1,
          select: { plan: true, status: true }
        },
        _count: {
          select: { deals: true, contacts: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formattedUsers = users.map((user: any) => ({
      ...user,
      subscription: user.subscriptions[0] || null,
      subscriptions: undefined,
    }));

    return NextResponse.json(formattedUsers);
  } catch (error) {
    console.error('Error fetching users:', error);
    return errorResponses.internalError();
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponses.badRequest('Invalid JSON body');
    }

    const validation = createUserSchema.safeParse(body);
    if (!validation.success) {
      const fieldErrors = validation.error.flatten().fieldErrors;
      const messages = Object.entries(fieldErrors)
        .map(([field, errs]) => `${field}: ${(errs as string[]).join(', ')}`)
        .join('; ');
      return NextResponse.json(
        { error: messages || 'Validation failed', code: 'VALIDATION_ERROR', details: fieldErrors },
        { status: 400 }
      );
    }

    const { name, email, password, role } = validation.data;

    if (role === 'superAdmin' && !isSuperAdmin(auth.user.role)) {
      return errorResponses.forbidden('Only Super Admin can create Super Admin users');
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: 'A user with this email already exists', code: 'EMAIL_EXISTS' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const sanitizedName = sanitizeObject({ name }).name as string;

    const user = await prisma.user.create({
      data: {
        name: sanitizedName || name,
        email,
        password: hashedPassword,
        role: role || 'user',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      }
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error: any) {
    console.error('Error creating user:', error?.message || error);
    const isDev = process.env.NODE_ENV !== 'production';
    return NextResponse.json(
      { error: isDev ? (error?.message || 'Internal server error') : 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
