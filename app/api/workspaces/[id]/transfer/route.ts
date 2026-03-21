export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id: params.id },
      include: { members: true },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    if (workspace.ownerId !== session.user.id) {
      return NextResponse.json({ error: 'Only the workspace owner can transfer ownership' }, { status: 403 });
    }

    const body = await request.json();
    const { newOwnerId } = body;

    if (!newOwnerId) {
      return NextResponse.json({ error: 'newOwnerId is required' }, { status: 400 });
    }

    if (newOwnerId === session.user.id) {
      return NextResponse.json({ error: 'You are already the owner' }, { status: 400 });
    }

    const newOwnerMembership = workspace.members.find((m) => m.userId === newOwnerId);
    if (!newOwnerMembership) {
      return NextResponse.json({ error: 'New owner must be an existing workspace member' }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.workspace.update({
        where: { id: params.id },
        data: { ownerId: newOwnerId },
      }),
      prisma.workspaceMember.update({
        where: { workspaceId_userId: { workspaceId: params.id, userId: newOwnerId } },
        data: { role: 'owner' },
      }),
      prisma.workspaceMember.update({
        where: { workspaceId_userId: { workspaceId: params.id, userId: session.user.id } },
        data: { role: 'admin' },
      }),
    ]);

    const updated = await prisma.workspace.findUnique({
      where: { id: params.id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: { include: { user: { select: { id: true, name: true, email: true } } } },
      },
    });

    return NextResponse.json({ ...updated, userRole: 'admin', memberCount: updated?.members.length });
  } catch (error) {
    console.error('Error transferring workspace ownership:', error);
    return NextResponse.json({ error: 'Failed to transfer ownership' }, { status: 500 });
  }
}
