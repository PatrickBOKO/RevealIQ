import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function getUserWorkspaceIds(userId: string): Promise<string[]> {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  return memberships.map((m: any) => m.workspaceId);
}

export async function getUserWorkspaceMembership(userId: string, workspaceId: string) {
  return prisma.workspaceMember.findFirst({
    where: { userId, workspaceId },
    select: { role: true },
  });
}

export async function assertWorkspaceAccess(
  userId: string,
  resourceWorkspaceId: string | null | undefined
): Promise<boolean> {
  if (!resourceWorkspaceId) return false;
  const membership = await getUserWorkspaceMembership(userId, resourceWorkspaceId);
  return membership !== null;
}

export function canMutate(role: string): boolean {
  return ['owner', 'admin', 'member'].includes(role);
}

export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  return session.user as any;
}

export function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export function forbidden() {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

export function notFound(resource = 'Resource') {
  return NextResponse.json({ error: `${resource} not found` }, { status: 404 });
}
