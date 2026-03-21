export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, errorResponses } from '@/lib/security/auth';

export async function GET() {
  try {
    // Require admin role
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    // Get statistics with proper error handling
    const [totalUsers, subscriptions, payments] = await Promise.all([
      prisma.user.count(),
      prisma.subscription.findMany({
        where: { status: 'active' }
      }),
      prisma.payment.findMany({
        where: { status: 'completed' }
      })
    ]);

    // Calculate active users based on recent activity (users with recent subscriptions)
    const recentSubscriptions = await prisma.subscription.findMany({
      where: {
        status: 'active',
        updatedAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        }
      }
    });
    const activeUsers = recentSubscriptions.length;

    // Calculate revenue
    const totalRevenue = payments.reduce(
      (sum, payment: any) => sum + (parseFloat(payment.amount?.toString() || '0')),
      0
    );

    // Calculate monthly revenue
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyPayments = payments.filter(
      (payment: any) => new Date(payment.createdAt) >= startOfMonth
    );

    const monthlyRevenue = monthlyPayments.reduce(
      (sum, payment: any) => sum + (parseFloat(payment.amount?.toString() || '0')),
      0
    );

    // Calculate conversion rate
    const conversionRate = totalUsers > 0 
      ? Math.round((subscriptions.length / totalUsers) * 100 * 10) / 10 
      : 0;

    return NextResponse.json({
      totalUsers,
      activeUsers,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      monthlyRevenue: Math.round(monthlyRevenue * 100) / 100,
      activeSubscriptions: subscriptions.length,
      conversionRate
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return errorResponses.internalError();
  }
}
