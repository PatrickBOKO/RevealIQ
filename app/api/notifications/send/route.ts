export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { sendFollowUpReminder, sendDealStageChange, sendPaymentConfirmation, sendWeeklyDigest } from '@/lib/email';
import { getWhatsAppLink } from '@/lib/whatsapp';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const body = await request.json();
    const { type, data } = body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, whatsapp: true, notifyEmail: true, notifyWhatsApp: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const results: { email?: boolean; whatsapp?: string } = {};

    if (type === 'followup_reminder') {
      const { dealName, contactName, daysOverdue } = data;
      if (user.notifyEmail) {
        results.email = await sendFollowUpReminder(user.email, dealName, contactName, daysOverdue);
      }
      if (user.notifyWhatsApp && user.whatsapp) {
        const msg = `RevealIQ: Follow-up reminder for ${dealName} (Contact: ${contactName}). ${daysOverdue > 0 ? `Overdue by ${daysOverdue} day(s)` : 'Due today'}`;
        results.whatsapp = getWhatsAppLink(user.whatsapp, msg);
      }
      await prisma.notificationLog.create({
        data: {
          userId: user.id,
          type: 'followup_reminder',
          channel: user.notifyEmail ? 'email' : 'whatsapp',
          subject: `Follow-up: ${dealName}`,
          message: `Follow-up reminder for ${dealName} with ${contactName}`,
          status: results.email ? 'sent' : 'pending',
        },
      });
    }

    if (type === 'deal_stage_change') {
      const { dealName, oldStage, newStage, value } = data;
      if (user.notifyEmail) {
        results.email = await sendDealStageChange(user.email, dealName, oldStage, newStage, value);
      }
      if (user.notifyWhatsApp && user.whatsapp) {
        const msg = `RevealIQ: Deal "${dealName}" moved from ${oldStage} to ${newStage} (Value: ${value})`;
        results.whatsapp = getWhatsAppLink(user.whatsapp, msg);
      }
      await prisma.notificationLog.create({
        data: {
          userId: user.id,
          type: 'deal_stage_change',
          channel: user.notifyEmail ? 'email' : 'whatsapp',
          subject: `Deal Updated: ${dealName}`,
          message: `${dealName}: ${oldStage} → ${newStage}`,
          status: results.email ? 'sent' : 'pending',
        },
      });
    }

    if (type === 'payment_confirmation') {
      const { amount, plan, currency } = data;
      if (user.notifyEmail) {
        results.email = await sendPaymentConfirmation(user.email, amount, plan, currency);
      }
      await prisma.notificationLog.create({
        data: {
          userId: user.id,
          type: 'payment_confirmation',
          channel: 'email',
          subject: `Payment Confirmed - ${plan}`,
          message: `Payment of ${amount} ${currency} for ${plan} plan`,
          status: results.email ? 'sent' : 'pending',
        },
      });
    }

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error('Error sending notification:', error);
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 });
  }
}