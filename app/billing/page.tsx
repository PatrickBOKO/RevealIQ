'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import MainLayout from '@/components/layout/main-layout';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  CreditCard,
  Check,
  Zap,
  Crown,
  Building2,
  AlertCircle,
  CheckCircle,
  XCircle,
  Loader2,
  ExternalLink,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from '@/contexts/language-context';

interface Plan {
  id: string;
  name: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  features: string[];
  popular?: boolean;
}

interface Subscription {
  id: string;
  plan: string;
  status: string;
  amount: string;
  currency: string;
  billingCycle: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
}

interface Payment {
  id: string;
  amount: string;
  currency: string;
  status: string;
  description: string;
  createdAt: string;
  paidAt: string | null;
}

const planIcons: Record<string, React.ReactNode> = {
  starter: <Zap className="w-6 h-6" />,
  professional: <Crown className="w-6 h-6" />,
  enterprise: <Building2 className="w-6 h-6" />,
};

export default function BillingPage() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [isConfigured, setIsConfigured] = useState(false);
  const [showTestInfo, setShowTestInfo] = useState(false);

  useEffect(() => {
    fetchData();
    // Handle redirect status
    const status = searchParams.get('status');
    if (status === 'success') {
      toast.success('Payment submitted! Your subscription will be activated shortly.');
    } else if (status === 'cancelled') {
      toast.error('Payment was cancelled.');
    }
  }, [searchParams]);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/payments', { credentials: 'include' });
      const data = await res.json();
      setSubscription(data.subscription);
      setPayments(data.payments || []);
      setPlans(data.plans || {});
      setIsConfigured(data.isConfigured);
    } catch (error) {
      console.error('Error fetching billing data:', error);
      toast.error('Failed to load billing information');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (planId: string) => {
    setProcessing(planId);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ planId, billingCycle }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 503) {
          setShowTestInfo(true);
          toast.error(data.message || 'Payment gateway not configured');
        } else {
          toast.error(data.error || 'Failed to initiate payment');
        }
        return;
      }

      // Create form and submit to PayFast
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = data.paymentUrl;
      form.target = '_self';

      Object.entries(data.paymentData).forEach(([key, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = value as string;
        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to process payment');
    } finally {
      setProcessing(null);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription?')) return;

    try {
      const res = await fetch('/api/payments/cancel', {
        method: 'POST',
        credentials: 'include',
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(data.message);
        fetchData();
      } else {
        toast.error(data.error || 'Failed to cancel subscription');
      }
    } catch (error) {
      toast.error('Failed to cancel subscription');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; icon: React.ReactNode }> = {
      active: { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-4 h-4" /> },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: <AlertCircle className="w-4 h-4" /> },
      cancelled: { color: 'bg-red-100 text-red-800', icon: <XCircle className="w-4 h-4" /> },
      completed: { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-4 h-4" /> },
      failed: { color: 'bg-red-100 text-red-800', icon: <XCircle className="w-4 h-4" /> },
    };

    const config = statusConfig[status] || { color: 'bg-gray-100 text-gray-800', icon: null };

    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.icon}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  if (loading) {
    return (
      <MainLayout title={t('billing.title')} subtitle={t('billing.subtitle')}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout title={t('billing.title')} subtitle={t('billing.subtitle')}>
      <div className="space-y-8">
        {/* Current Subscription */}
        {subscription && subscription.status === 'active' && (
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-indigo-100 text-sm">{t('billing.currentPlan')}</p>
                <h3 className="text-2xl font-bold mt-1">
                  {plans[subscription.plan]?.name || subscription.plan} Plan
                </h3>
                <p className="text-indigo-100 mt-2">
                  R{subscription.amount} / {subscription.billingCycle === 'monthly' ? t('billing.monthly') : t('billing.yearly')}
                </p>
                {subscription.currentPeriodEnd && (
                  <p className="text-indigo-200 text-sm mt-1">
                    {t('billing.renewsOn')} {formatDate(subscription.currentPeriodEnd)}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4">
                {getStatusBadge(subscription.status)}
                <button
                  onClick={handleCancelSubscription}
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
                >
                  {t('billing.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PayFast Configuration Warning */}
        {!isConfigured && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
            <div className="flex gap-4">
              <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-amber-800">Payment Gateway Not Configured</h3>
                <p className="text-amber-700 mt-1 text-sm">
                  PayFast credentials are not set. To enable payments, add the following to your .env file:
                </p>
                <pre className="mt-3 bg-amber-100 p-3 rounded-lg text-xs font-mono text-amber-900 overflow-x-auto">
{`PAYFAST_SANDBOX=true
PAYFAST_MERCHANT_ID=your_merchant_id
PAYFAST_MERCHANT_KEY=your_merchant_key
PAYFAST_PASSPHRASE=your_passphrase`}
                </pre>
                <button
                  onClick={() => setShowTestInfo(!showTestInfo)}
                  className="mt-3 text-amber-700 hover:text-amber-800 text-sm font-medium flex items-center gap-1"
                >
                  <Info className="w-4 h-4" />
                  {showTestInfo ? 'Hide' : 'Show'} Test Credentials
                </button>
                {showTestInfo && (
                  <div className="mt-3 bg-white p-4 rounded-lg border border-amber-200">
                    <h4 className="font-medium text-gray-900">PayFast Sandbox Test Credentials</h4>
                    <p className="text-sm text-gray-600 mt-1">For testing purposes, you can use:</p>
                    <ul className="mt-2 text-sm text-gray-700 space-y-1">
                      <li><strong>Merchant ID:</strong> 10000100</li>
                      <li><strong>Merchant Key:</strong> 46f0cd694581a</li>
                      <li><strong>Passphrase:</strong> jt7NOE43FZPn</li>
                    </ul>
                    <p className="text-sm text-gray-600 mt-3">Test Credit Cards:</p>
                    <ul className="mt-1 text-sm text-gray-700 space-y-1">
                      <li><strong>Visa:</strong> 4000000000000002</li>
                      <li><strong>Mastercard:</strong> 5200000000000015</li>
                      <li><strong>CVV:</strong> 123, <strong>Expiry:</strong> Any future date</li>
                    </ul>
                    <a
                      href="https://sandbox.payfast.co.za"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                    >
                      Create Sandbox Account <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Billing Cycle Toggle */}
        <div className="flex items-center justify-center gap-4">
          <span className={`text-sm ${billingCycle === 'monthly' ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
            {t('billing.monthly')}
          </span>
          <button
            onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
            className="relative inline-flex h-6 w-11 items-center rounded-full bg-indigo-600 transition-colors"
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                billingCycle === 'yearly' ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className={`text-sm ${billingCycle === 'yearly' ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
            {t('billing.yearly')} <span className="text-green-600 font-medium">{t('billing.savePercent')}</span>
          </span>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {Object.values(plans).map((plan) => {
            const isCurrentPlan = subscription?.plan === plan.id && subscription?.status === 'active';
            const price = billingCycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;

            return (
              <div
                key={plan.id}
                className={`relative bg-white rounded-2xl border-2 p-6 ${
                  plan.popular ? 'border-indigo-500 shadow-lg' : 'border-gray-200'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-indigo-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                      MOST POPULAR
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-3 mb-4">
                  <div className={`p-2 rounded-lg ${plan.popular ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-600'}`}>
                    {planIcons[plan.id]}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
                    <p className="text-sm text-gray-500">{plan.description}</p>
                  </div>
                </div>

                <div className="mb-6">
                  <span className="text-4xl font-bold text-gray-900">R{price}</span>
                  <span className="text-gray-500">/{billingCycle === 'yearly' ? 'year' : 'month'}</span>
                </div>

                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-600">{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={isCurrentPlan || processing === plan.id}
                  className={`w-full py-3 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                    isCurrentPlan
                      ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                      : plan.popular
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {processing === plan.id ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t('common.loading')}
                    </>
                  ) : isCurrentPlan ? (
                    t('billing.currentPlan')
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      {t('billing.subscribe')}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Payment History */}
        {payments.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">{t('billing.paymentHistory')}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(payment.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {payment.description || 'Subscription Payment'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        R{payment.amount}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(payment.status)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Payment Methods Info */}
        <div className="bg-gray-50 rounded-xl p-6">
          <h3 className="font-semibold text-gray-900 mb-4">{t('billing.paymentMethods')}</h3>
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-12 h-8 bg-white rounded border flex items-center justify-center">
                <span className="text-blue-600 font-bold text-xs">VISA</span>
              </div>
              <span className="text-sm text-gray-600">Visa</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-12 h-8 bg-white rounded border flex items-center justify-center">
                <span className="text-orange-500 font-bold text-xs">MC</span>
              </div>
              <span className="text-sm text-gray-600">Mastercard</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-12 h-8 bg-white rounded border flex items-center justify-center">
                <span className="text-green-600 font-bold text-xs">EFT</span>
              </div>
              <span className="text-sm text-gray-600">Instant EFT</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-12 h-8 bg-white rounded border flex items-center justify-center">
                <span className="text-gray-600 font-bold text-xs">OZOW</span>
              </div>
              <span className="text-sm text-gray-600">Ozow</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-4">
            All payments are processed securely through PayFast, South Africa's leading payment gateway.
            Your payment information is never stored on our servers.
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
