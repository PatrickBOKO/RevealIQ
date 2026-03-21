export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { assertWorkspaceAccess, forbidden, notFound } from '@/lib/workspace-guard';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as any).id;

    const organization = await prisma.organization.findUnique({
      where: { id: params.id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        contacts: true,
        deals: {
          include: { contact: true },
        },
        _count: { select: { contacts: true, deals: true } },
      },
    });

    if (!organization) return notFound('Organization');
    if (!(await assertWorkspaceAccess(userId, organization.workspaceId))) return forbidden();

    return NextResponse.json({
      ...organization,
      annualRevenue: organization.annualRevenue?.toString() ?? null,
      deals: organization.deals?.map((deal: any) => ({
        ...deal,
        value: deal.value?.toString() ?? '0',
      })) ?? [],
    });
  } catch (error) {
    console.error('Error fetching organization:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as any).id;

    const existing = await prisma.organization.findUnique({ where: { id: params.id }, select: { workspaceId: true } });
    if (!existing) return notFound('Organization');
    if (!(await assertWorkspaceAccess(userId, existing.workspaceId))) return forbidden();

    const data = await request.json();

    const organization = await prisma.organization.update({
      where: { id: params.id },
      data: {
        companyName: data.companyName,
        industry: data.industry || null,
        website: data.website || null,
        location: data.location || null,
        size: data.size || null,
        annualRevenue: data.annualRevenue || null,
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { contacts: true, deals: true } },
      },
    });

    return NextResponse.json({
      ...organization,
      annualRevenue: organization.annualRevenue?.toString() ?? null,
    });
  } catch (error) {
    console.error('Error updating organization:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as any).id;

    const existing = await prisma.organization.findUnique({ where: { id: params.id }, select: { workspaceId: true } });
    if (!existing) return notFound('Organization');
    if (!(await assertWorkspaceAccess(userId, existing.workspaceId))) return forbidden();

    await prisma.organization.delete({ where: { id: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting organization:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}