import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    console.warn('[onboarding-seen] GET: no session user id');
    return NextResponse.json({ hasSeenOnboarding: false }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { hasSeenOnboarding: true },
  });
  return NextResponse.json({ hasSeenOnboarding: user?.hasSeenOnboarding ?? false });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      console.warn('[onboarding-seen] POST: no session user id', JSON.stringify(session));
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await prisma.user.update({
      where: { id: session.user.id },
      data: { hasSeenOnboarding: true },
    });
    console.log('[onboarding-seen] POST: marked hasSeenOnboarding=true for', session.user.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[onboarding-seen] POST error:', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
