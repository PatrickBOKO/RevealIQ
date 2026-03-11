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

    // Get all deals (filtered by workspace if provided)
    const deals = await prisma.deal.findMany({ where });

    // Calculate metrics
    const openDeals = deals.filter(d => d.status === 'Open');
    const wonDeals = deals.filter(d => d.status === 'Won');
    const lostDeals = deals.filter(d => d.status === 'Lost');

    // Pipeline value (open deals)
    const totalPipelineValue = openDeals.reduce(
      (sum, deal) => sum + Number(deal.value || 0),
      0
    );

    // Forecast revenue (value * probability for open deals)
    const forecastRevenue = openDeals.reduce(
      (sum, deal) => sum + (Number(deal.value || 0) * (deal.probability || 0) / 100),
      0
    );

    // YTD Revenue (won deals this year)
    const currentYear = new Date().getFullYear();
    const ytdWonDeals = wonDeals.filter(
      d => new Date(d.updatedAt).getFullYear() === currentYear
    );
    const ytdRevenue = ytdWonDeals.reduce(
      (sum, deal) => sum + Number(deal.value || 0),
      0
    );

    // Win rate
    const closedDeals = wonDeals.length + lostDeals.length;
    const winRate = closedDeals > 0 ? Math.round((wonDeals.length / closedDeals) * 100) : 0;

    // Lead count
    const leadCount = deals.filter(d => d.stage === 'Lead').length;

    // Average deal value
    const avgDealValue = deals.length > 0
      ? deals.reduce((sum, d) => sum + Number(d.value || 0), 0) / deals.length
      : 0;

    // Follow-up needed (last contact > 7 days and not closed)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const followUpCount = deals.filter(
      d => d.status === 'Open' && 
           !['Closed Won', 'Closed Lost'].includes(d.stage) &&
           new Date(d.lastContactDate) < sevenDaysAgo
    ).length;

    return NextResponse.json({
      totalPipelineValue,
      forecastRevenue,
      ytdRevenue,
      dealsWon: wonDeals.length,
      dealsLost: lostDeals.length,
      winRate,
      leadCount,
      avgDealValue,
      followUpCount,
    });
  } catch (error) {
    console.error('Error fetching metrics:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}