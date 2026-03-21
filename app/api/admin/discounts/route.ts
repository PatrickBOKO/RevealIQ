export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, errorResponses } from '@/lib/security/auth';
import { createDiscountSchema } from '@/lib/security/validation';
import { sanitizeString } from '@/lib/security/sanitize';

export async function GET() {
  try {
    // Require admin role
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    const discounts = await prisma.discount.findMany({
      orderBy: { createdAt: 'desc' }
    });

    // Serialize Decimal values
    const serializedDiscounts = discounts.map((discount: any) => ({
      ...discount,
      value: discount.value?.toString() ?? '0',
    }));

    return NextResponse.json(serializedDiscounts);
  } catch (error) {
    console.error('Error fetching discounts:', error);
    return errorResponses.internalError();
  }
}

export async function POST(request: Request) {
  try {
    // Require admin role
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    // Parse request body
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponses.badRequest('Invalid JSON body');
    }

    // Validate input
    const validation = createDiscountSchema.safeParse(body);
    if (!validation.success) {
      return errorResponses.validationError(
        validation.error.flatten().fieldErrors as Record<string, string[]>
      );
    }

    const { code, type, value, description, maxUses, validUntil, active, minPlanLevel } = validation.data;

    // Check for existing code
    const existing = await prisma.discount.findUnique({
      where: { code: code.toUpperCase() }
    });

    if (existing) {
      return errorResponses.badRequest('Discount code already exists');
    }

    // Validate percentage doesn't exceed 100
    if (type === 'percentage' && (value as number) > 100) {
      return errorResponses.badRequest('Percentage discount cannot exceed 100%');
    }

    // Create discount
    const discount = await prisma.discount.create({
      data: {
        code: code.toUpperCase(),
        type,
        value,
        description: description ? sanitizeString(description) : null,
        maxUses: maxUses || null,
        validUntil: validUntil ? new Date(validUntil) : null,
        active: active ?? true,
        minPlanLevel: minPlanLevel || null,
        createdById: auth.user.id,
      }
    });

    return NextResponse.json({
      ...discount,
      value: discount.value?.toString() ?? '0',
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating discount:', error);
    return errorResponses.internalError();
  }
}
