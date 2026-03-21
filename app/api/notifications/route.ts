export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';
import { getUserWorkspaceMembership } from '@/lib/workspace-guard';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspaceId');

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    const membership = await getUserWorkspaceMembership(userId, workspaceId);
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

    const followupDeals = await prisma.deal.findMany({
      where: {
        workspaceId,
        ownerId: userId,
        status: 'Open',
        stage: { notIn: ['Closed Won', 'Closed Lost'] },
        lastContactDate: { lt: sevenDaysAgo },
      },
      include: { organization: true, contact: true },
      take: 5,
      orderBy: { lastContactDate: 'asc' },
    });

    const recentActivities = await prisma.activity.findMany({
      where: {
        userId,
        createdAt: { gte: threeDaysAgo },
        deal: { workspaceId },
      },
      include: {
        deal: { include: { organization: true } },
        user: { select: { id: true, name: true, email: true } },
      },
      take: 5,
      orderBy: { createdAt: 'desc' },
    });

    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const closingDeals = await prisma.deal.findMany({
      where: {
        workspaceId,
        ownerId: userId,
        status: 'Open',
        stage: { notIn: ['Closed Won', 'Closed Lost'] },
        expectedClose: { gte: now, lte: nextWeek },
      },
      include: { organization: true },
      take: 5,
      orderBy: { expectedClose: 'asc' },
    });

    const notifications: Array<{
      id: string;
      type: string;
      title: string;
      message: string;
      dealId: string;
      timestamp: Date;
      priority: string;
    }> = [];

    // Add follow-up notifications
    for (const deal of followupDeals) {
      const daysAgo = Math.floor(
        (now.getTime() - new Date(deal.lastContactDate).getTime()) / (1000 * 60 * 60 * 24)
      );
      notifications.push({
        id: `followup-${deal.id}`,
        type: 'followup',
        title: 'Follow-up Needed',
        message: `${deal.name} hasn't been contacted in ${daysAgo} days`,
        dealId: deal.id,
        timestamp: deal.lastContactDate,
        priority: daysAgo > 14 ? 'high' : 'medium',
      });
    }

    // Add closing soon notifications
    for (const deal of closingDeals) {
      if (!deal.expectedClose) continue;
      const daysUntil = Math.ceil(
        (new Date(deal.expectedClose).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      notifications.push({
        id: `closing-${deal.id}`,
        type: 'closing',
        title: 'Deal Closing Soon',
        message: `${deal.name} is expected to close in ${daysUntil} day${daysUntil === 1 ? '' : 's'}`,
        dealId: deal.id,
        timestamp: deal.expectedClose,
        priority: daysUntil <= 2 ? 'high' : 'medium',
      });
    }

    // Add recent activity notifications
    for (const activity of recentActivities) {
      notifications.push({
        id: `activity-${activity.id}`,
        type: 'activity',
        title: activity.type === 'stage_change' ? 'Stage Changed' : 'Activity Logged',
        message: activity.notes || `Activity on ${activity.deal.name}`,
        dealId: activity.dealId,
        timestamp: activity.createdAt,
        priority: 'low',
      });
    }

    // Sort by priority and timestamp
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    notifications.sort((a, b) => {
      if (priorityOrder[a.priority as keyof typeof priorityOrder] !== priorityOrder[b.priority as keyof typeof priorityOrder]) {
        return priorityOrder[a.priority as keyof typeof priorityOrder] - priorityOrder[b.priority as keyof typeof priorityOrder];
      }
      const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return timeB - timeA;
    });

    return NextResponse.json({
      notifications: notifications.slice(0, 10),
      unreadCount: followupDeals.length + closingDeals.length,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}
