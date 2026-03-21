export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';
import { checkPlanLimit } from '@/lib/plans';

// Generate slug from workspace name
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get workspaces where user is a member
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: session.user.id },
      include: {
        workspace: {
          include: {
            owner: { select: { id: true, name: true, email: true } },
            members: {
              include: { user: { select: { id: true, name: true, email: true } } },
            },
          },
        },
      },
    });

    const workspaces = memberships.map((m: any) => ({
      ...m.workspace,
      userRole: m.role,
      memberCount: m.workspace.members.length,
    }));

    return NextResponse.json(workspaces);
  } catch (error) {
    console.error('Error fetching workspaces:', error);
    return NextResponse.json({ error: 'Failed to fetch workspaces' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description } = body;

    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: 'Workspace name is required' }, { status: 400 });
    }

    // Check plan limits (superAdmin/admin bypass)
    const userRole = (session.user as any).role;
    if (userRole !== 'superAdmin' && userRole !== 'admin') {
      const workspaceCount = await prisma.workspaceMember.count({
        where: { userId: session.user.id, role: 'owner' },
      });
      const limitCheck = await checkPlanLimit(session.user.id, 'workspaces', workspaceCount);
      if (!limitCheck.allowed) {
        return NextResponse.json(
          { error: `You have reached the maximum of ${limitCheck.limit} workspace(s) on your ${limitCheck.plan} plan. Please upgrade to create more.` },
          { status: 403 }
        );
      }
    }

    // Generate unique slug
    let slug = generateSlug(name);
    let slugExists = await prisma.workspace.findUnique({ where: { slug } });
    let counter = 1;
    while (slugExists) {
      slug = `${generateSlug(name)}-${counter}`;
      slugExists = await prisma.workspace.findUnique({ where: { slug } });
      counter++;
    }

    // Create workspace and add owner as member
    const workspace = await prisma.workspace.create({
      data: {
        name: name.trim(),
        slug,
        description: description?.trim() || null,
        ownerId: session.user.id,
        members: {
          create: {
            userId: session.user.id,
            role: 'owner',
          },
        },
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    return NextResponse.json({
      ...workspace,
      userRole: 'owner',
      memberCount: workspace.members.length,
    });
  } catch (error) {
    console.error('Error creating workspace:', error);
    return NextResponse.json({ error: 'Failed to create workspace' }, { status: 500 });
  }
}
