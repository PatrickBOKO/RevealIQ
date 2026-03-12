export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';
import { buildPaymentData, SUBSCRIPTION_PLANS, PAYFAST_URL, isPayFastConfigured, PlanId } from '@/lib/payfast';

// GET - Fetch user's subscription and payment history
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get active subscription
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: session.user.id,
        status: { in: ['active', 'pending'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get payment history
    const payments = await prisma.payment.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return NextResponse.json({
      subscription: subscription ? {
        ...subscription,
        amount: subscription.amount.toString(),
      } : null,
      payments: payments.map((p) => ({
        ...p,
        amount: p.amount.toString(),
      })),
      plans: SUBSCRIPTION_PLANS,
      isConfigured: isPayFastConfigured(),
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json({ error: 'Failed to fetch payments' }, { status: 500 });
  }
}

// POST - Create a new payment/subscription
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { planId, billingCycle = 'monthly', currency = 'ZAR' } = body as { planId: PlanId; billingCycle: 'monthly' | 'yearly'; currency?: string };

    // Validate plan
    const plan = SUBSCRIPTION_PLANS[planId];
    if (!plan) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    // Check if PayFast is configured
    if (!isPayFastConfigured()) {
      return NextResponse.json({
        error: 'Payment gateway not configured',
        message: 'PayFast credentials are not set. Please add PAYFAST_MERCHANT_ID, PAYFAST_MERCHANT_KEY to .env file.',
      }, { status: 503 });
    }

    const amount = billingCycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;

    // Get user details
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Create subscription record
    const subscription = await prisma.subscription.create({
      data: {
        userId: session.user.id,
        plan: planId,
        status: 'pending',
        amount: amount,
        currency: currency,
        billingCycle,
      },
    });

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        userId: session.user.id,
        subscriptionId: subscription.id,
        amount: amount,
        currency: currency,
        status: 'pending',
        paymentGateway: 'payfast',
        description: `${plan.name} Plan - ${billingCycle === 'yearly' ? 'Annual' : 'Monthly'} Subscription`,
      },
    });

    // Parse user name
    const nameParts = user.name.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    // Build PayFast payment data
    const paymentData = buildPaymentData({
      paymentId: payment.id,
      amount: amount,
      itemName: `RevealIQ ${plan.name} Plan`,
      itemDescription: `${billingCycle === 'yearly' ? 'Annual' : 'Monthly'} subscription to RevealIQ ${plan.name}`,
      email: user.email,
      firstName,
      lastName,
      subscriptionType: 1, // Subscription
      frequency: billingCycle === 'yearly' ? 6 : 3, // 3=monthly, 6=annually
      cycles: 0, // Indefinite
    });

    return NextResponse.json({
      paymentUrl: PAYFAST_URL,
      paymentData,
      paymentId: payment.id,
      subscriptionId: subscription.id,
    });
  } catch (error) {
    console.error('Error creating payment:', error);
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 });
  }
}
