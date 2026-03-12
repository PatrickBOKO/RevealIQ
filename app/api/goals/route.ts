export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Get current month's goal
    const goal = await prisma.goal.findFirst({
      where: {
        userId: session.user.id,
        type: 'monthly',
        year: currentYear,
        month: currentMonth,
      },
    });

    // Calculate current month's revenue (closed won deals)
    const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

    const wonDeals = await prisma.deal.findMany({
      where: {
        stage: 'Closed Won',
        updatedAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const currentRevenue = wonDeals.reduce(
      (sum, deal) => sum + Number(deal.value),
      0
    );

    // Calculate forecast for the month
    const openDeals = await prisma.deal.findMany({
      where: {
        status: 'Open',
        stage: { notIn: ['Closed Won', 'Closed Lost'] },
        expectedClose: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const forecastRevenue = openDeals.reduce(
      (sum, deal) => sum + (Number(deal.value) * deal.probability) / 100,
      0
    );

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    return NextResponse.json({
      goal: goal ? { ...goal, targetValue: goal.targetValue.toString() } : null,
      currentRevenue,
      forecastRevenue,
      totalProjected: currentRevenue + forecastRevenue,
      progress: goal ? (currentRevenue / Number(goal.targetValue)) * 100 : 0,
      month: currentMonth,
      monthName: monthNames[currentMonth - 1],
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

    const body = await request.json();
    const { targetValue, month, year, type = 'monthly' } = body;

    if (!targetValue || !year) {
      return NextResponse.json(
        { error: 'Target value and year are required' },
        { status: 400 }
      );
    }

    const goal = await prisma.goal.upsert({
      where: {
        userId_type_year_month: {
          userId: session.user.id,
          type,
          year,
          month: month || null,
        },
      },
      update: {
        targetValue: parseFloat(targetValue),
      },
      create: {
        userId: session.user.id,
        type,
        targetValue: parseFloat(targetValue),
        month: month || null,
        year,
      },
    });

    return NextResponse.json({ ...goal, targetValue: goal.targetValue.toString() });
  } catch (error) {
    console.error('Error saving goal:', error);
    return NextResponse.json({ error: 'Failed to save goal' }, { status: 500 });
  }
}
