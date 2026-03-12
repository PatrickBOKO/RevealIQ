export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { sendFollowUpReminder } from '@/lib/email';
import { getWhatsAppLink } from '@/lib/whatsapp';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { notes } = await request.json();
    const userId = (session.user as any).id;

    const deal = await prisma.deal.findUnique({
      where: { id: params.id },
      include: {
        contact: { select: { name: true, phone: true } },
      },
    });

    if (!deal) {
      return NextResponse.json({ error: 'Deal not found' }, { status: 404 });
    }

    // Update last contact date
    await prisma.deal.update({
      where: { id: params.id },
      data: { lastContactDate: new Date() },
    });

    // Create activity log
    const activity = await prisma.activity.create({
      data: {
        dealId: params.id,
        userId,
        type: 'follow_up',
        notes: notes || 'Follow-up completed',
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, phone: true, notifyEmail: true, notifyWhatsApp: true },
    });

    let whatsappLink: string | undefined;

    if (user?.notifyEmail) {
      const contactName = deal.contact?.name || 'Unknown';
      const lastContact = deal.lastContactDate;
      const daysOverdue = lastContact
        ? Math.floor((Date.now() - new Date(lastContact).getTime()) / 86400000)
        : 0;
      sendFollowUpReminder(user.email, deal.name, contactName, daysOverdue).catch(() => {});
    }

    if (user?.notifyWhatsApp && user.phone) {
      const msg = `✅ Follow-up logged for deal "${deal.name}"${deal.contact?.name ? ` with ${deal.contact.name}` : ''}. Notes: ${notes || 'Follow-up completed'}`;
      whatsappLink = getWhatsAppLink(user.phone, msg);
    }

    return NextResponse.json({ ...activity, whatsappLink });
  } catch (error) {
    console.error('Error logging follow-up:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}