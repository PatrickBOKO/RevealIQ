export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { assertWorkspaceAccess, forbidden, notFound } from '@/lib/workspace-guard';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as any).id;

    const deal = await prisma.deal.findUnique({
      where: { id: params.id },
      include: {
        organization: true,
        contact: true,
        owner: { select: { id: true, name: true, email: true } },
        activities: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!deal) return notFound('Deal');
    if (!(await assertWorkspaceAccess(userId, deal.workspaceId))) return forbidden();

    return NextResponse.json({
      ...deal,
      value: deal.value?.toString() ?? '0',
    });
  } catch (error) {
    console.error('Error fetching deal:', error);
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
    const userId = (session.user as any).id;

    const existing = await prisma.deal.findUnique({ where: { id: params.id }, select: { workspaceId: true, stage: true } });
    if (!existing) return notFound('Deal');
    if (!(await assertWorkspaceAccess(userId, existing.workspaceId))) return forbidden();

    const data = await request.json();
    const stageChanged = data.stage && existing.stage !== data.stage;

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.organizationId !== undefined) updateData.organizationId = data.organizationId || null;
    if (data.contactId !== undefined) updateData.contactId = data.contactId || null;
    if (data.stage !== undefined) updateData.stage = data.stage;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.value !== undefined) updateData.value = data.value;
    if (data.probability !== undefined) updateData.probability = data.probability;
    if (data.expectedClose !== undefined) updateData.expectedClose = data.expectedClose ? new Date(data.expectedClose) : null;
    if (data.source !== undefined) updateData.source = data.source;
    if (data.lossReason !== undefined) updateData.lossReason = data.lossReason;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.lastContactDate !== undefined) updateData.lastContactDate = new Date(data.lastContactDate);

    const deal = await prisma.deal.update({
      where: { id: params.id },
      data: updateData,
      include: {
        organization: true,
        contact: true,
        owner: { select: { id: true, name: true, email: true } },
      },
    });

    if (stageChanged) {
      await prisma.activity.create({
        data: {
          dealId: deal.id,
          userId,
          type: 'stage_change',
          notes: `Stage changed from ${existing.stage} to ${data.stage}`,
        },
      });
    }

    return NextResponse.json({
      ...deal,
      value: deal.value?.toString() ?? '0',
    });
  } catch (error) {
    console.error('Error updating deal:', error);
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
    const userId = (session.user as any).id;

    const existing = await prisma.deal.findUnique({ where: { id: params.id }, select: { workspaceId: true } });
    if (!existing) return notFound('Deal');
    if (!(await assertWorkspaceAccess(userId, existing.workspaceId))) return forbidden();

    await prisma.deal.delete({ where: { id: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting deal:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}