export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, errorResponses } from '@/lib/security/auth';
import { createFollowUpSchema } from '@/lib/security/validation';
import { sanitizeForStorage } from '@/lib/security/sanitize';
import { getUserWorkspaceMembership } from '@/lib/workspace-guard';

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (!auth.success) return auth.response;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const dealId = searchParams.get('dealId');
    const view = searchParams.get('view') || 'all';
    const workspaceId = searchParams.get('workspaceId');

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    const membership = await getUserWorkspaceMembership(auth.user.id, workspaceId);
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const where: any = {
      userId: auth.user.id,
      deal: { workspaceId },
    };

    if (status) where.status = status;
    if (dealId) where.dealId = dealId;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    const weekEnd = new Date(todayStart.getTime() + 7 * 24 * 60 * 60 * 1000);

    if (view === 'today') {
      where.dueDate = { gte: todayStart, lt: todayEnd };
      where.status = 'pending';
    } else if (view === 'week') {
      where.dueDate = { gte: todayStart, lt: weekEnd };
      where.status = 'pending';
    } else if (view === 'overdue') {
      where.dueDate = { lt: todayStart };
      where.status = 'pending';
    } else if (view === 'completed') {
      where.status = 'completed';
    } else if (view === 'pending') {
      where.status = 'pending';
    }

    const followups = await prisma.followUp.findMany({
      where,
      include: {
        deal: {
          include: {
            organization: true,
            contact: true
          }
        },
        user: { select: { id: true, name: true, email: true } }
      },
      orderBy: [
        { status: 'asc' },
        { dueDate: 'asc' },
        { priority: 'desc' }
      ]
    });

    const enrichedFollowups = followups.map((followup: any) => {
      const dueDate = new Date(followup.dueDate);
      const isOverdue = followup.status === 'pending' && dueDate < todayStart;
      const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return { ...followup, isOverdue, daysUntilDue };
    });

    return NextResponse.json(enrichedFollowups);
  } catch (error) {
    console.error('Error fetching followups:', error);
    return errorResponses.internalError();
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (!auth.success) return auth.response;

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponses.badRequest('Invalid JSON body');
    }

    const validation = createFollowUpSchema.safeParse(body);
    if (!validation.success) {
      return errorResponses.validationError(
        validation.error.flatten().fieldErrors as Record<string, string[]>
      );
    }

    const data = validation.data;

    const deal = await prisma.deal.findUnique({
      where: { id: data.dealId },
      select: { id: true, workspaceId: true },
    });

    if (!deal) return errorResponses.notFound('Deal');

    if (!deal.workspaceId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const membership = await getUserWorkspaceMembership(auth.user.id, deal.workspaceId);
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const followup = await prisma.followUp.create({
      data: {
        dealId: data.dealId,
        userId: auth.user.id,
        title: sanitizeForStorage(data.title) as string,
        description: data.description ? sanitizeForStorage(data.description) : null,
        dueDate: new Date(data.dueDate),
        dueTime: data.dueTime || null,
        priority: data.priority || 'medium',
        status: 'pending'
      },
      include: {
        deal: {
          include: {
            organization: true,
            contact: true
          }
        },
        user: { select: { id: true, name: true, email: true } }
      }
    });

    await prisma.activity.create({
      data: {
        dealId: data.dealId,
        userId: auth.user.id,
        type: 'followup',
        notes: `Scheduled follow-up: ${sanitizeForStorage(data.title)}`
      }
    });

    return NextResponse.json(followup, { status: 201 });
  } catch (error) {
    console.error('Error creating followup:', error);
    return errorResponses.internalError();
  }
}
