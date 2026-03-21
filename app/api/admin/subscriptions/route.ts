export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, errorResponses } from '@/lib/security/auth';

export async function GET() {
  try {
    // Require admin role
    const auth = await requireAdmin();
    if (!auth.success) return auth.response;

    const subscriptions = await prisma.subscription.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Serialize Decimal values
    const serializedSubscriptions = subscriptions.map((sub: any) => ({
      ...sub,
      amount: sub.amount?.toString() ?? '0',
    }));

    return NextResponse.json(serializedSubscriptions);
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    return errorResponses.internalError();
  }
}
