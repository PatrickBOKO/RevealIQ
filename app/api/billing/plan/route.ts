export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ plan: 'free' });
    }

    const userId = (session.user as any).id;

    const subscription = await prisma.subscription.findFirst({
      where: { userId, status: 'active' },
      orderBy: { createdAt: 'desc' },
    });

    if (subscription) {
      return NextResponse.json({ plan: subscription.plan });
    }

    const workspace = await prisma.workspace.findFirst({
      where: {
        members: { some: { userId } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ plan: workspace?.plan || 'free' });
  } catch (error) {
    console.error('[billing/plan] Error:', error);
    return NextResponse.json({ plan: 'free' });
  }
}
