export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

async function isAdmin(session: any) {
  if (!session?.user) return false;
  const user = await prisma.user.findUnique({ where: { id: (session.user as any).id }, select: { role: true } });
  return user?.role === 'admin' || user?.role === 'superadmin';
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!(await isAdmin(session))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [totalUsers, totalDeals, totalContacts, totalOrganizations, activeSubscriptions, totalRevenue] = await Promise.all([
      prisma.user.count(),
      prisma.deal.count(),
      prisma.contact.count(),
      prisma.organization.count(),
      prisma.subscription.count({ where: { status: 'active' } }),
      prisma.payment.aggregate({ where: { status: 'completed' }, _sum: { amount: true } }),
    ]);

    const recentUsers = await prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      _count: { role: true },
    });

    return NextResponse.json({
      totalUsers,
      totalDeals,
      totalContacts,
      totalOrganizations,
      activeSubscriptions,
      totalRevenue: totalRevenue._sum.amount?.toString() || '0',
      recentUsers,
      usersByRole: usersByRole.map((r) => ({ role: r.role, count: r._count.role })),
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}