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

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    const goal = await prisma.goal.findFirst({
      where: {
        userId,
        workspaceId,
        type: 'monthly',
        year: currentYear,
        month: currentMonth,
      },
    });

    const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

    const wonDeals = await prisma.deal.findMany({
      where: {
        workspaceId,
        stage: 'Closed Won',
        updatedAt: { gte: startOfMonth, lte: endOfMonth },
      },
    });

    const currentRevenue = wonDeals.reduce(
      (sum: number, deal: any) => sum + Number(deal.value), 0
    );

    const openDeals = await prisma.deal.findMany({
      where: {
        workspaceId,
        status: 'Open',
        stage: { notIn: ['Closed Won', 'Closed Lost'] },
        expectedClose: { gte: startOfMonth, lte: endOfMonth },
      },
    });

    const forecastRevenue = openDeals.reduce(
      (sum: number, deal: any) => sum + (Number(deal.value) * deal.probability) / 100, 0
    );

    return NextResponse.json({
      goal: goal ? { ...goal, targetValue: goal.targetValue.toString() } : null,
      currentRevenue,
      forecastRevenue,
      totalProjected: currentRevenue + forecastRevenue,
      progress: goal ? (currentRevenue / Number(goal.targetValue)) * 100 : 0,
      month: currentMonth,
      year: currentYear,
    });
  } catch (error) {
    console.error('Error fetching goals:', error);
    return NextResponse.json({ error: 'Failed to fetch goals' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as any).id;

    const body = await request.json();
    const { targetValue, month, year, type = 'monthly', workspaceId } = body;

    if (!targetValue || !year || !workspaceId) {
      return NextResponse.json(
        { error: 'targetValue, year, and workspaceId are required' },
        { status: 400 }
      );
    }

    const membership = await getUserWorkspaceMembership(userId, workspaceId);
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const existingGoal = await prisma.goal.findFirst({
      where: {
        userId,
        workspaceId,
        type,
        year,
        month: month || null,
      },
    });

    let goal;
    if (existingGoal) {
      goal = await prisma.goal.update({
        where: { id: existingGoal.id },
        data: { targetValue: parseFloat(targetValue) },
      });
    } else {
      goal = await prisma.goal.create({
        data: {
          userId,
          workspaceId,
          type,
          targetValue: parseFloat(targetValue),
          month: month || null,
          year,
        },
      });
    }

    return NextResponse.json({ ...goal, targetValue: goal.targetValue.toString() });
  } catch (error) {
    console.error('Error saving goal:', error);
    return NextResponse.json({ error: 'Failed to save goal' }, { status: 500 });
  }
}
