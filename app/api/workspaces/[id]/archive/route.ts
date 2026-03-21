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

    const workspace = await prisma.workspace.findUnique({ where: { id: params.id } });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    if (workspace.ownerId !== session.user.id) {
      return NextResponse.json({ error: 'Only the workspace owner can archive this workspace' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const restore = body.restore === true;

    const updated = await prisma.workspace.update({
      where: { id: params.id },
      data: {
        isArchived: !restore,
        archivedAt: restore ? null : new Date(),
      },
    });

    return NextResponse.json({ success: true, isArchived: updated.isArchived });
  } catch (error) {
    console.error('Error archiving workspace:', error);
    return NextResponse.json({ error: 'Failed to archive workspace' }, { status: 500 });
  }
}
