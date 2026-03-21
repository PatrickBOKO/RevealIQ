export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, errorResponses } from '@/lib/security/auth';
import { updateDiscountSchema, idSchema } from '@/lib/security/validation';
import { sanitizeString } from '@/lib/security/sanitize';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Require admin role
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    // Validate ID parameter
    const idValidation = idSchema.safeParse(params.id);
    if (!idValidation.success) {
      return errorResponses.badRequest('Invalid discount ID');
    }
    const discountId = params.id;

    // Parse request body
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponses.badRequest('Invalid JSON body');
    }

    // Validate input
    const validation = updateDiscountSchema.safeParse(body);
    if (!validation.success) {
      return errorResponses.validationError(
        validation.error.flatten().fieldErrors as Record<string, string[]>
      );
    }

    // Check if discount exists
    const existing = await prisma.discount.findUnique({
      where: { id: discountId }
    });

    if (!existing) {
      return errorResponses.notFound('Discount');
    }

    const { code, type, value, description, maxUses, validUntil, active, minPlanLevel } = validation.data;

    // Build update data
    const updateData: any = {};
    if (code !== undefined) updateData.code = code.toUpperCase();
    if (type !== undefined) updateData.type = type;
    if (value !== undefined) {
      // Validate percentage doesn't exceed 100
      if ((type || existing.type) === 'percentage' && (value as number) > 100) {
        return errorResponses.badRequest('Percentage discount cannot exceed 100%');
      }
      updateData.value = value;
    }
    if (description !== undefined) updateData.description = description ? sanitizeString(description) : null;
    if (maxUses !== undefined) updateData.maxUses = maxUses;
    if (validUntil !== undefined) updateData.validUntil = validUntil ? new Date(validUntil) : null;
    if (active !== undefined) updateData.active = active;
    if (minPlanLevel !== undefined) updateData.minPlanLevel = minPlanLevel;

    // Update discount
    const discount = await prisma.discount.update({
      where: { id: discountId },
      data: updateData
    });

    return NextResponse.json({
      ...discount,
      value: discount.value?.toString() ?? '0',
    });
  } catch (error) {
    console.error('Error updating discount:', error);
    return errorResponses.internalError();
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Require admin role
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    // Validate ID parameter
    const idValidation = idSchema.safeParse(params.id);
    if (!idValidation.success) {
      return errorResponses.badRequest('Invalid discount ID');
    }
    const discountId = params.id;

    // Check if discount exists
    const existing = await prisma.discount.findUnique({
      where: { id: discountId }
    });

    if (!existing) {
      return errorResponses.notFound('Discount');
    }

    await prisma.discount.delete({ where: { id: discountId } });

    return NextResponse.json({ success: true, message: 'Discount deleted successfully' });
  } catch (error) {
    console.error('Error deleting discount:', error);
    return errorResponses.internalError();
  }
}
