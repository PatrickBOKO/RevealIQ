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

    const contact = await prisma.contact.findUnique({
      where: { id: params.id },
      include: {
        organization: true,
        owner: { select: { id: true, name: true, email: true } },
        deals: {
          include: { organization: true },
        },
      },
    });

    if (!contact) return notFound('Contact');

    if (!(await assertWorkspaceAccess(userId, contact.workspaceId))) return forbidden();

    const serializedContact = {
      ...contact,
      deals: contact.deals?.map((deal: any) => ({
        ...deal,
        value: deal.value?.toString() ?? '0',
      })) ?? [],
    };

    return NextResponse.json(serializedContact);
  } catch (error) {
    console.error('Error fetching contact:', error);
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

    const existing = await prisma.contact.findUnique({ where: { id: params.id }, select: { workspaceId: true } });
    if (!existing) return notFound('Contact');
    if (!(await assertWorkspaceAccess(userId, existing.workspaceId))) return forbidden();

    const data = await request.json();

    const contact = await prisma.contact.update({
      where: { id: params.id },
      data: {
        name: data.name,
        email: data.email || null,
        phone: data.phone || null,
        position: data.position || null,
        notes: data.notes || null,
        organizationId: data.organizationId || null,
      },
      include: {
        organization: true,
        owner: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json(contact);
  } catch (error) {
    console.error('Error updating contact:', error);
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

    const existing = await prisma.contact.findUnique({ where: { id: params.id }, select: { workspaceId: true } });
    if (!existing) return notFound('Contact');
    if (!(await assertWorkspaceAccess(userId, existing.workspaceId))) return forbidden();

    await prisma.contact.delete({ where: { id: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting contact:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}