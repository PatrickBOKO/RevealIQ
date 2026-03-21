export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';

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

    const workspace = await prisma.workspace.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        accentColor: true,
        timezone: true,
        currency: true,
        language: true,
        fiscalYearStart: true,
        isArchived: true,
        archivedAt: true,
        createdAt: true,
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    return NextResponse.json(workspace);
  } catch (error) {
    console.error('Error fetching workspace settings:', error);
    return NextResponse.json({ error: 'Failed to fetch workspace settings' }, { status: 500 });
  }
}

export async function PUT(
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

    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, accentColor, timezone, currency, language, fiscalYearStart } = body;

    const validTimezones = (Intl as any).supportedValuesOf?.('timeZone') as string[] ?? [];
    if (timezone && validTimezones.length > 0 && !validTimezones.includes(timezone)) {
      return NextResponse.json({ error: 'Invalid timezone' }, { status: 400 });
    }

    if (fiscalYearStart !== undefined && (fiscalYearStart < 1 || fiscalYearStart > 12)) {
      return NextResponse.json({ error: 'fiscalYearStart must be 1-12' }, { status: 400 });
    }

    const workspace = await prisma.workspace.update({
      where: { id: params.id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(accentColor !== undefined && { accentColor: accentColor || null }),
        ...(timezone !== undefined && { timezone }),
        ...(currency !== undefined && { currency }),
        ...(language !== undefined && { language }),
        ...(fiscalYearStart !== undefined && { fiscalYearStart }),
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: { include: { user: { select: { id: true, name: true, email: true } } } },
      },
    });

    return NextResponse.json({ ...workspace, userRole: membership.role, memberCount: workspace.members.length });
  } catch (error) {
    console.error('Error updating workspace settings:', error);
    return NextResponse.json({ error: 'Failed to update workspace settings' }, { status: 500 });
  }
}
