export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { validateITN } from '@/lib/payfast';

// Send payment confirmation email
async function sendPaymentConfirmationEmail(
  email: string,
  name: string,
  amount: number,
  currency: string,
  plan: string,
  paymentId: string
) {
  try {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .header h1 { color: white; margin: 0; font-size: 24px; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .success-badge { display: inline-block; background: #10b981; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; margin: 20px 0; }
          .details { background: white; padding: 20px; border-radius: 10px; margin: 20px 0; }
          .details-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
          .details-row:last-child { border-bottom: none; }
          .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
          .button { display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>RevealIQ</h1>
          </div>
          <div class="content">
            <p style="text-align: center;"><span class="success-badge">✓ Payment Successful</span></p>
            <h2>Thank you for your payment!</h2>
            <p>Hi ${name || 'there'},</p>
            <p>Your payment has been successfully processed. Here are the details:</p>
            <div class="details">
              <div class="details-row">
                <span>Plan</span>
                <strong>${plan}</strong>
              </div>
              <div class="details-row">
                <span>Amount</span>
                <strong>${currency} ${amount.toFixed(2)}</strong>
              </div>
              <div class="details-row">
                <span>Payment ID</span>
                <span style="font-family: monospace; font-size: 12px;">${paymentId}</span>
              </div>
              <div class="details-row">
                <span>Date</span>
                <span>${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}</span>
              </div>
            </div>
            <p>You now have full access to all features included in your ${plan} plan.</p>
            <p style="text-align: center;">
              <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/dashboard" class="button">Go to Dashboard</a>
            </p>
            <p style="color: #6b7280; font-size: 14px;">If you have any questions about your subscription, please contact our support team.</p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} RevealIQ. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const response = await fetch('https://medici-holding.abacus.ai/api/sendNotificationEmail', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        webapp_deployment_id: process.env.WEB_APP_ID,
        notification_id: process.env.NOTIF_ID_PAYMENT_CONFIRMATION,
        email: email,
        subject: `Payment Confirmed - RevealIQ ${plan} Plan`,
        html_body: htmlContent,
      }),
    });

    if (!response.ok) {
      console.error('Failed to send payment confirmation email:', await response.text());
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error sending payment confirmation email:', error);
    return false;
  }
}

// PayFast ITN (Instant Transaction Notification) Handler
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const pfData: Record<string, string> = {};
    
    formData.forEach((value, key) => {
      pfData[key] = value.toString();
    });

    console.log('PayFast ITN received:', pfData);

    // Build param string for validation
    const pfParamString = Object.entries(pfData)
      .filter(([key]) => key !== 'signature')
      .map(([key, value]) => `${key}=${encodeURIComponent(value).replace(/%20/g, '+')}`)
      .join('&');

    // Validate ITN
    const isValid = await validateITN(pfData, pfParamString);
    
    if (!isValid) {
      console.error('PayFast ITN validation failed');
      return NextResponse.json({ error: 'Invalid ITN' }, { status: 400 });
    }

    const paymentId = pfData.m_payment_id;
    const paymentStatus = pfData.payment_status;
    const pfPaymentId = pfData.pf_payment_id;
    const amountGross = parseFloat(pfData.amount_gross);

    // Find the payment with user data
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { 
        subscription: true,
        user: { select: { email: true, name: true } }
      },
    });

    if (!payment) {
      console.error('Payment not found:', paymentId);
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    // Verify amount
    if (Math.abs(Number(payment.amount) - amountGross) > 0.01) {
      console.error('Amount mismatch:', { expected: payment.amount, received: amountGross });
      return NextResponse.json({ error: 'Amount mismatch' }, { status: 400 });
    }

    // Process based on payment status
    if (paymentStatus === 'COMPLETE') {
      // Update payment
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'completed',
          gatewayPaymentId: pfPaymentId,
          gatewayReference: pfData.m_payment_id,
          paymentMethod: pfData.payment_method || 'credit_card',
          paidAt: new Date(),
          metadata: pfData,
        },
      });

      // Update subscription if exists
      if (payment.subscriptionId) {
        const now = new Date();
        const billingCycle = payment.subscription?.billingCycle || 'monthly';
        const periodEnd = new Date(now);
        
        if (billingCycle === 'yearly') {
          periodEnd.setFullYear(periodEnd.getFullYear() + 1);
        } else {
          periodEnd.setMonth(periodEnd.getMonth() + 1);
        }

        await prisma.subscription.update({
          where: { id: payment.subscriptionId },
          data: {
            status: 'active',
            currentPeriodStart: now,
            currentPeriodEnd: periodEnd,
          },
        });
      }

      // Send payment confirmation email
      if (payment.user) {
        const planName = payment.subscription?.plan 
          ? payment.subscription.plan.charAt(0).toUpperCase() + payment.subscription.plan.slice(1)
          : 'Subscription';
        
        await sendPaymentConfirmationEmail(
          payment.user.email,
          payment.user.name,
          Number(payment.amount),
          payment.currency,
          planName,
          payment.id
        );
      }

      console.log('Payment completed successfully:', paymentId);
    } else if (paymentStatus === 'FAILED') {
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'failed',
          metadata: pfData,
        },
      });

      if (payment.subscriptionId) {
        await prisma.subscription.update({
          where: { id: payment.subscriptionId },
          data: { status: 'cancelled' },
        });
      }

      console.log('Payment failed:', paymentId);
    } else if (paymentStatus === 'CANCELLED') {
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'failed',
          metadata: pfData,
        },
      });

      if (payment.subscriptionId) {
        await prisma.subscription.update({
          where: { id: payment.subscriptionId },
          data: { status: 'cancelled' },
        });
      }

      console.log('Payment cancelled:', paymentId);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error processing PayFast ITN:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
