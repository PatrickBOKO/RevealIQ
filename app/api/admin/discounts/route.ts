export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

async function isAdmin(session: any) {
  if (!session?.user) return false;
  const user = await prisma.user.findUnique({ where: { id: (session.user as any).id }, select: { role: true } });
  return user?.role === 'admin' || user?.role === 'superadmin';
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!(await isAdmin(session))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const discounts = await prisma.discount.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { subscriptions: true } } },
    });

    return NextResponse.json(discounts.map((d) => ({
      ...d,
      value: d.value.toString(),
      usageCount: d._count.subscriptions,
    })));
  } catch (error) {
    console.error('Error fetching discounts:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!(await isAdmin(session))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const data = await request.json();
    const userId = (session!.user as any).id;

    if (!data.code || !data.value) {
      return NextResponse.json({ error: 'Code and value are required' }, { status: 400 });
    }

    const existing = await prisma.discount.findUnique({ where: { code: data.code.toUpperCase() } });
    if (existing) {
      return NextResponse.json({ error: 'Discount code already exists' }, { status: 409 });
    }

    const discount = await prisma.discount.create({
      data: {
        code: data.code.toUpperCase(),
        description: data.description || null,
        type: data.type || 'percentage',
        value: parseFloat(data.value),
        currency: data.currency || null,
        maxUses: data.maxUses ? parseInt(data.maxUses) : null,
        minPlanLevel: data.minPlanLevel || null,
        validFrom: data.validFrom ? new Date(data.validFrom) : new Date(),
        validUntil: data.validUntil ? new Date(data.validUntil) : null,
        active: data.active !== false,
        createdBy: userId,
      },
    });

    return NextResponse.json({ ...discount, value: discount.value.toString() });
  } catch (error) {
    console.error('Error creating discount:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!(await isAdmin(session))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    await prisma.discount.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting discount:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}