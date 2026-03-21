export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const followUp = await prisma.followUp.findUnique({
      where: { id: params.id },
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

    if (!followUp) {
      return NextResponse.json({ error: 'Follow-up not found' }, { status: 404 });
    }

    return NextResponse.json({
      ...followUp,
      deal: {
        ...followUp.deal,
        value: followUp.deal.value?.toString() ?? '0',
      },
    });
  } catch (error) {
    console.error('Error fetching follow-up:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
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
      include: { deal: true },
    });

    if (!existingFollowUp) {
      return NextResponse.json({ error: 'Follow-up not found' }, { status: 404 });
    }

    const updateData: any = {};

    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.dueDate !== undefined) updateData.dueDate = new Date(data.dueDate);
    if (data.dueTime !== undefined) updateData.dueTime = data.dueTime;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.status !== undefined) {
      updateData.status = data.status;
      if (data.status === 'completed' && existingFollowUp.status !== 'completed') {
        updateData.completedAt = new Date();
      }
    }

    const followUp = await prisma.followUp.update({
      where: { id: params.id },
      data: updateData,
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

    // If marked as completed, update deal's lastContactDate and create activity
    if (data.status === 'completed' && existingFollowUp.status !== 'completed') {
      await prisma.deal.update({
        where: { id: followUp.dealId },
        data: { lastContactDate: new Date() },
      });

      await prisma.activity.create({
        data: {
          dealId: followUp.dealId,
          userId,
          type: 'follow_up',
          notes: `Completed follow-up: ${followUp.title}`,
        },
      });
    }

    return NextResponse.json({
      ...followUp,
      deal: {
        ...followUp.deal,
        value: followUp.deal.value?.toString() ?? '0',
      },
    });
  } catch (error) {
    console.error('Error updating follow-up:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await prisma.followUp.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting follow-up:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
