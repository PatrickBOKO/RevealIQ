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

    const userId = (session.user as any).id;
    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view') || 'all';
    const workspaceId = searchParams.get('workspaceId');

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (7 - today.getDay()));

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Build where clause with owner or workspace scoping
    const where: any = {
      ...(workspaceId ? { workspaceId } : { ownerId: userId }),
      status: 'Open',
      stage: { notIn: ['Closed Won', 'Closed Lost'] },
      lastContactDate: { lt: sevenDaysAgo },
    };

    // Get all deals that need follow-up (last contact > 7 days and not closed)
    const deals = await prisma.deal.findMany({
      where,
      include: {
        organization: true,
        contact: true,
        owner: { select: { id: true, name: true, email: true } },
      },
      orderBy: { lastContactDate: 'asc' },
    });

    const serializedDeals = deals.map((deal: any) => ({
      ...deal,
      value: deal.value?.toString() ?? '0',
      daysOverdue: Math.floor(
        (now.getTime() - new Date(deal.lastContactDate).getTime()) / (1000 * 60 * 60 * 24)
      ),
    }));

    // Filter by view
    let filteredDeals = serializedDeals;
    if (view === 'today') {
      const fourteenDaysAgo = new Date();
      fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
      filteredDeals = serializedDeals.filter(
        (d: any) => new Date(d.lastContactDate) <= fourteenDaysAgo
      );
    } else if (view === 'week') {
      filteredDeals = serializedDeals.filter((d: any) => d.daysOverdue <= 14);
    } else if (view === 'overdue') {
      filteredDeals = serializedDeals.filter((d: any) => d.daysOverdue > 14);
    }

    return NextResponse.json(filteredDeals);
  } catch (error) {
    console.error('Error fetching follow-ups:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}