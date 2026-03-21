export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import {
  requireAdmin,
  errorResponses,
  isSuperAdmin
} from '@/lib/security/auth';
import { updateUserSchema, idSchema } from '@/lib/security/validation';
import { sanitizeObject } from '@/lib/security/sanitize';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    const idValidation = idSchema.safeParse(params.id);
    if (!idValidation.success) {
      return errorResponses.badRequest('Invalid user ID');
    }
    const userId = params.id;

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponses.badRequest('Invalid JSON body');
    }

    const validation = updateUserSchema.safeParse(body);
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

    const { name, role, password } = validation.data;

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });

    if (!targetUser) {
      return errorResponses.notFound('User');
    }

    if (role === 'superAdmin' && !isSuperAdmin(auth.user.role)) {
      return errorResponses.forbidden('Only Super Admin can assign Super Admin role');
    }

    if (targetUser.role === 'superAdmin' && !isSuperAdmin(auth.user.role)) {
      return errorResponses.forbidden('Only Super Admin can modify Super Admin users');
    }

    const updateData: any = {};
    if (name) updateData.name = sanitizeObject({ name }).name;
    if (role) updateData.role = role;

    if (password) {
      updateData.password = await bcrypt.hash(password, 12);
    }

    if (Object.keys(updateData).length === 0) {
      return errorResponses.badRequest('No valid fields to update');
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      }
    });

    return NextResponse.json(user);
  } catch (error: any) {
    console.error('Error updating user:', error?.message || error);
    const isDev = process.env.NODE_ENV !== 'production';
    return NextResponse.json(
      { error: isDev ? (error?.message || 'Internal server error') : 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    const idValidation = idSchema.safeParse(params.id);
    if (!idValidation.success) {
      return errorResponses.badRequest('Invalid user ID');
    }
    const userId = params.id;

    if (userId === auth.user.id) {
      return errorResponses.badRequest('Cannot delete your own account');
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });

    if (!targetUser) {
      return errorResponses.notFound('User');
    }

    if (targetUser.role === 'superAdmin' && !isSuperAdmin(auth.user.role)) {
      return errorResponses.forbidden('Only Super Admin can delete Super Admin users');
    }

    await prisma.$transaction(async (tx) => {
      await tx.workspaceMember.deleteMany({ where: { userId } });
      await tx.activity.deleteMany({ where: { userId } });
      await tx.followUp.deleteMany({ where: { userId } });
      await tx.notificationLog.deleteMany({ where: { userId } });
      await tx.goal.deleteMany({ where: { userId } });
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.payment.deleteMany({ where: { userId } });
      await tx.subscription.deleteMany({ where: { userId } });
      await tx.deal.updateMany({ where: { ownerId: userId }, data: {} });
      await tx.contact.updateMany({ where: { ownerId: userId }, data: {} });
      await tx.organization.updateMany({ where: { ownerId: userId }, data: {} });
      await tx.user.delete({ where: { id: userId } });
    });

    return NextResponse.json({ success: true, message: 'User deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting user:', error?.message || error);
    const isDev = process.env.NODE_ENV !== 'production';
    return NextResponse.json(
      { error: isDev ? (error?.message || 'Internal server error') : 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
