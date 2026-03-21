export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { notes } = await request.json();
    const userId = (session.user as any).id;

    // Update last contact date
    await prisma.deal.update({
      where: { id: params.id },
      data: { lastContactDate: new Date() },
    });

    // Create activity log
    const activity = await prisma.activity.create({
      data: {
        dealId: params.id,
        userId,
        type: 'follow_up',
        notes: notes || 'Follow-up completed',
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(activity);
  } catch (error) {
    console.error('Error logging follow-up:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}