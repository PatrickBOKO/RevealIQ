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
    const stage = searchParams.get('stage');
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const search = searchParams.get('search');
    const workspaceId = searchParams.get('workspaceId');
    const sortBy = searchParams.get('sortBy') || 'updatedAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const where: any = {};

    // Filter by workspace if provided
    if (workspaceId) {
      where.workspaceId = workspaceId;
    }

    if (stage && stage !== 'all') where.stage = stage;
    if (status && status !== 'all') where.status = status;
    if (priority && priority !== 'all') where.priority = priority;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { organization: { companyName: { contains: search, mode: 'insensitive' } } },
        { contact: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const deals = await prisma.deal.findMany({
      where,
      include: {
        organization: true,
        contact: true,
        owner: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
      },
      orderBy: { [sortBy]: sortOrder },
    });

    const serializedDeals = deals.map(deal => ({
      ...deal,
      value: deal.value?.toString() ?? '0',
    }));

    return NextResponse.json(serializedDeals);
  } catch (error) {
    console.error('Error fetching deals:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await request.json();
    const userId = (session.user as any).id;

    const deal = await prisma.deal.create({
      data: {
        name: data.name,
        organizationId: data.organizationId || null,
        contactId: data.contactId || null,
        ownerId: userId,
        workspaceId: data.workspaceId || null,
        stage: data.stage || 'Lead',
        status: data.status || 'Open',
        value: data.value || 0,
        probability: data.probability || 10,
        expectedClose: data.expectedClose ? new Date(data.expectedClose) : null,
        source: data.source || null,
        priority: data.priority || 'Medium',
        notes: data.notes || null,
        lastContactDate: new Date(),
      },
      include: {
        organization: true,
        contact: true,
        owner: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({
      ...deal,
      value: deal.value?.toString() ?? '0',
    });
  } catch (error) {
    console.error('Error creating deal:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}