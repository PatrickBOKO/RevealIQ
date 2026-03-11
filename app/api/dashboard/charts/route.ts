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
    const workspaceId = searchParams.get('workspaceId');

    // Build where clause for workspace filtering
    const where: any = {};
    if (workspaceId) {
      where.workspaceId = workspaceId;
    }

    const deals = await prisma.deal.findMany({ where });

    // Monthly revenue (last 6 months)
    const monthlyRevenue = [];
    const now = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const monthName = date.toLocaleDateString('en-US', { month: 'short' });

      // Actual revenue (won deals in this month)
      const revenue = deals
        .filter(d => {
          const dealDate = new Date(d.updatedAt);
          return d.status === 'Won' && 
                 dealDate >= date && 
                 dealDate <= monthEnd;
        })
        .reduce((sum, d) => sum + Number(d.value || 0), 0);

      // Forecast for future months
      const forecast = i === 0 || i > 0 ? deals
        .filter(d => {
          const closeDate = d.expectedClose ? new Date(d.expectedClose) : null;
          return d.status === 'Open' && 
                 closeDate && 
                 closeDate >= date && 
                 closeDate <= monthEnd;
        })
        .reduce((sum, d) => sum + (Number(d.value || 0) * (d.probability || 0) / 100), 0)
        : 0;

      monthlyRevenue.push({
        month: monthName,
        revenue: Math.round(revenue),
        forecast: Math.round(forecast),
      });
    }

    // Pipeline by stage
    const stages = ['Lead', 'Qualified', 'Demo', 'Proposal', 'Closed Won', 'Closed Lost'];
    const pipelineByStage = stages.map(stage => {
      const stageDeals = deals.filter(d => d.stage === stage);
      return {
        stage,
        count: stageDeals.length,
        value: stageDeals.reduce((sum, d) => sum + Number(d.value || 0), 0),
      };
    });

    // Deals by source
    const sources: Record<string, number> = {};
    deals.forEach(d => {
      const source = d.source || 'Unknown';
      sources[source] = (sources[source] || 0) + 1;
    });
    const dealsBySource = Object.entries(sources).map(([name, value]) => ({ name, value }));

    return NextResponse.json({
      monthlyRevenue,
      pipelineByStage,
      dealsBySource,
    });
  } catch (error) {
    console.error('Error fetching charts:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}