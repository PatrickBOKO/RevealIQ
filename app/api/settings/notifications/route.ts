export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

// In a real implementation, this would save to a database
// For now, we'll just return success since notification preferences
// would be stored in a user preferences table
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const preferences = await request.json();

    // In a real implementation, save to database:
    // await prisma.userPreferences.upsert({
    //   where: { userId: session.user.id },
    //   update: { notifications: preferences },
    //   create: { userId: session.user.id, notifications: preferences },
    // });

    console.log('Notification preferences updated:', preferences);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating notifications:', error);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}
