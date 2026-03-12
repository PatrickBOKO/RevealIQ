export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    const discount = await prisma.discount.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!discount) {
      return NextResponse.json({ error: 'Discount code not found' }, { status: 404 });
    }

    if (!discount.active) {
      return NextResponse.json({ error: 'Discount code is inactive' }, { status: 400 });
    }

    const now = new Date();
    if (discount.validFrom && now < discount.validFrom) {
      return NextResponse.json({ error: 'Discount code is not yet valid' }, { status: 400 });
    }

    if (discount.validUntil && now > discount.validUntil) {
      return NextResponse.json({ error: 'Discount code has expired' }, { status: 400 });
    }

    if (discount.maxUses && discount.usedCount >= discount.maxUses) {
      return NextResponse.json({ error: 'Discount code usage limit reached' }, { status: 400 });
    }

    return NextResponse.json({
      code: discount.code,
      type: discount.type,
      value: discount.value.toString(),
      description: discount.description,
    });
  } catch (error) {
    console.error('Error validating discount:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}