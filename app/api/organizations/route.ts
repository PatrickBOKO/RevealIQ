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
    const search = searchParams.get('search');
    const workspaceId = searchParams.get('workspaceId');

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    const membership = await prisma.workspaceMember.findFirst({
      where: { userId, workspaceId },
    });
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const where: any = { workspaceId };

    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { industry: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }

    const organizations = await prisma.organization.findMany({
      where,
      include: {
        owner: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
        _count: { select: { contacts: true, deals: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const serializedOrgs = organizations.map((org: any) => ({
      ...org,
      annualRevenue: org.annualRevenue?.toString() ?? null,
    }));

    return NextResponse.json(serializedOrgs);
  } catch (error) {
    console.error('Error fetching organizations:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as any).id;

    const data = await request.json();

    if (!data.workspaceId) {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    const membership = await prisma.workspaceMember.findFirst({
      where: { userId, workspaceId: data.workspaceId },
    });
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const organization = await prisma.organization.create({
      data: {
        companyName: data.companyName,
        industry: data.industry || null,
        website: data.website || null,
        location: data.location || null,
        size: data.size || null,
        annualRevenue: data.annualRevenue || null,
        workspaceId: data.workspaceId,
        ownerId: userId,
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
        _count: { select: { contacts: true, deals: true } },
      },
    });

    return NextResponse.json({
      ...organization,
      annualRevenue: organization.annualRevenue?.toString() ?? null,
    });
  } catch (error) {
    console.error('Error creating organization:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}