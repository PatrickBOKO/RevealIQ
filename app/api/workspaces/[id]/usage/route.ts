export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';
import { getUserPlan, PLAN_LIMITS } from '@/lib/plans';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId: params.id, userId: session.user.id } },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const [contacts, deals, organizations, members, plan] = await Promise.all([
      prisma.contact.count({ where: { workspaceId: params.id } }),
      prisma.deal.count({ where: { workspaceId: params.id } }),
      prisma.organization.count({ where: { workspaceId: params.id } }),
      prisma.workspaceMember.count({ where: { workspaceId: params.id } }),
      getUserPlan(session.user.id),
    ]);

    const limits = PLAN_LIMITS[plan];

    return NextResponse.json({
      plan,
      usage: {
        contacts: { used: contacts, limit: limits.maxContacts },
        deals: { used: deals, limit: limits.maxDeals },
        organizations: { used: organizations, limit: limits.maxOrganizations },
        members: { used: members, limit: limits.maxWorkspaceMembers },
      },
    });
  } catch (error) {
    console.error('Error fetching workspace usage:', error);
    return NextResponse.json({ error: 'Failed to fetch workspace usage' }, { status: 500 });
  }
}
