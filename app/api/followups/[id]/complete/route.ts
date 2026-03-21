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

    const data = await request.json();
    const userId = (session.user as any).id;

    const existingFollowUp = await prisma.followUp.findUnique({
      where: { id: params.id },
    });

    if (!existingFollowUp) {
      return NextResponse.json({ error: 'Follow-up not found' }, { status: 404 });
    }

    // Update follow-up as completed
    const followUp = await prisma.followUp.update({
      where: { id: params.id },
      data: {
        status: 'completed',
        completedAt: new Date(),
      },
      include: {
        deal: {
          include: {
            organization: true,
            contact: true,
          },
        },
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Update deal's lastContactDate
    await prisma.deal.update({
      where: { id: followUp.dealId },
      data: { lastContactDate: new Date() },
    });

    // Create activity record
    await prisma.activity.create({
      data: {
        dealId: followUp.dealId,
        userId,
        type: 'follow_up',
        notes: data.notes || `Completed follow-up: ${followUp.title}`,
      },
    });

    return NextResponse.json({
      ...followUp,
      deal: {
        ...followUp.deal,
        value: followUp.deal.value?.toString() ?? '0',
      },
    });
  } catch (error) {
    console.error('Error completing follow-up:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
