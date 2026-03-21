export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { code, planId } = await request.json();

    if (!code) {
      return NextResponse.json({ error: 'Discount code required' }, { status: 400 });
    }

    const discount = await prisma.discount.findUnique({
      where: { code: code.toUpperCase() }
    });

    if (!discount) {
      return NextResponse.json({ error: 'Invalid discount code' }, { status: 404 });
    }

    // Check if active
    if (!discount.active) {
      return NextResponse.json({ error: 'This discount code is no longer active' }, { status: 400 });
    }

    // Check if expired
    if (discount.validUntil && new Date(discount.validUntil) < new Date()) {
      return NextResponse.json({ error: 'This discount code has expired' }, { status: 400 });
    }

    // Check max uses
    if (discount.maxUses && discount.usedCount >= discount.maxUses) {
      return NextResponse.json({ error: 'This discount code has reached its maximum uses' }, { status: 400 });
    }

    // Check minimum plan level
    const planLevels: Record<string, number> = { starter: 1, professional: 2, enterprise: 3 };
    if (discount.minPlanLevel && planId) {
      const minLevel = planLevels[discount.minPlanLevel] || 0;
      const selectedLevel = planLevels[planId] || 0;
      if (selectedLevel < minLevel) {
        return NextResponse.json({ 
          error: `This discount requires ${discount.minPlanLevel} plan or higher` 
        }, { status: 400 });
      }
    }

    return NextResponse.json({
      valid: true,
      discount: {
        id: discount.id,
        code: discount.code,
        type: discount.type,
        value: discount.value.toString(),
        description: discount.description,
      }
    });
  } catch (error) {
    console.error('Error validating discount:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
