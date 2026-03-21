'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDate } from '@/lib/utils';
import { formatCurrencyAmount, getPricingForCurrency, currencies, CurrencyCode } from '@/lib/currency';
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
  Tag,
  Globe,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from '@/contexts/language-context';

interface Plan {
  id: string;
  name: string;
  description: string;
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

interface AppliedDiscount {
  id: string;
  code: string;
  type: string;
  value: string;
  description: string | null;
}

const planIcons: Record<string, React.ReactNode> = {
  starter: <Zap className="w-6 h-6" />,
  professional: <Crown className="w-6 h-6" />,
  enterprise: <Building2 className="w-6 h-6" />,
};

const planIds = ['starter', 'professional', 'enterprise'] as const;
const popularPlan = 'professional';
const planFeaturesKey: Record<string, string> = {
  starter: 'starterFeatures',
  professional: 'professionalFeatures',
  enterprise: 'enterpriseFeatures',
};

export default function BillingPage() {
  const { t, language, translations } = useTranslation();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isConfigured, setIsConfigured] = useState(false);
  const [showTestInfo, setShowTestInfo] = useState(false);
  
  // Currency & Discount
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('USD');
  const [discountCode, setDiscountCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<AppliedDiscount | null>(null);
  const [validatingDiscount, setValidatingDiscount] = useState(false);

  useEffect(() => {
    fetchData();
    // Handle redirect status
    const status = searchParams.get('status');
    if (status === 'success') {
      toast.success(t('billing.paymentSuccess'));
    } else if (status === 'cancelled') {
      toast.error(t('common.cancel'));
    }
  }, [searchParams]);

  // Set default currency based on language
  useEffect(() => {
    const currencyMap: Record<string, CurrencyCode> = {
      en: 'USD',
      es: 'EUR',
      fr: 'XOF',
    };
    setSelectedCurrency(currencyMap[language] || 'USD');
  }, [language]);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/payments', { credentials: 'include' });
      const data = await res.json();
      setSubscription(data.subscription);
      setPayments(data.payments || []);
      setIsConfigured(data.isConfigured);
    } catch (error) {
      console.error('Error fetching billing data:', error);
      toast.error(t('errors.genericError'));
    } finally {
      setLoading(false);
    }
  };

  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) {
      toast.error(t('billing.discountCode') + ' ' + t('common.required'));
      return;
    }

    setValidatingDiscount(true);
    try {
      const res = await fetch('/api/discounts/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: discountCode }),
      });

      const data = await res.json();

      if (res.ok && data.valid) {
        setAppliedDiscount(data.discount);
        toast.success(t('billing.discountApplied'));
      } else {
        toast.error(data.error || t('billing.invalidDiscount'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    } finally {
      setValidatingDiscount(false);
    }
  };

  const removeDiscount = () => {
    setAppliedDiscount(null);
    setDiscountCode('');
  };

  const calculateDiscountedPrice = (price: number) => {
    if (!appliedDiscount) return price;
    
    if (appliedDiscount.type === 'percentage') {
      return Math.round(price * (1 - parseFloat(appliedDiscount.value) / 100));
    } else {
      return Math.max(0, price - parseFloat(appliedDiscount.value));
    }
  };

  const handleSubscribe = async (planId: string) => {
    setProcessing(planId);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ 
          planId, 
          billingCycle, 
          currency: selectedCurrency,
          discountCode: appliedDiscount?.code,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 503) {
          setShowTestInfo(true);
          toast.error(data.message || 'Payment gateway not configured');
        } else {
          toast.error(data.error || t('errors.genericError'));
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
      toast.error(t('errors.genericError'));
    } finally {
      setProcessing(null);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm(t('billing.cancelConfirm'))) return;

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
        toast.error(data.error || t('errors.genericError'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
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

  const pricing = getPricingForCurrency(selectedCurrency);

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
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-indigo-100 text-sm">{t('billing.currentPlan')}</p>
                <h3 className="text-2xl font-bold mt-1">
                  {t(`billing.plans.${subscription.plan}`) || subscription.plan}
                </h3>
                <p className="text-indigo-100 mt-2">
                  {formatCurrencyAmount(parseFloat(subscription.amount), subscription.currency as CurrencyCode)} / {subscription.billingCycle === 'monthly' ? t('billing.monthly') : t('billing.yearly')}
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
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-medium transition-colors"
                >
                  {t('billing.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Currency Selector */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-xl">
              <Globe className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{t('settings.currencyPreferences')}</p>
              <p className="text-sm text-gray-500">{t('settings.currencyDescription')}</p>
            </div>
          </div>
          <Select value={selectedCurrency} onValueChange={(v) => setSelectedCurrency(v as CurrencyCode)}>
            <SelectTrigger className="w-full sm:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(currencies).map((curr) => (
                <SelectItem key={curr.code} value={curr.code}>
                  {curr.symbol} - {t(`billing.currencies.${curr.code}`) || curr.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Discount Code */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="p-2 bg-green-100 rounded-xl">
                <Tag className="w-5 h-5 text-green-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900">{t('billing.applyDiscount')}</p>
                {appliedDiscount ? (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm text-green-600 font-medium">
                      {appliedDiscount.code}: {appliedDiscount.type === 'percentage' ? `${appliedDiscount.value}% ${t('billing.discountOff')}` : `${formatCurrencyAmount(parseFloat(appliedDiscount.value), selectedCurrency)} ${t('billing.discountOff')}`}
                    </span>
                    <button onClick={removeDiscount} className="text-xs text-red-600 hover:underline">
                      {t('common.remove')}
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">{t('billing.discountCode')}</p>
                )}
              </div>
            </div>
            {!appliedDiscount && (
              <div className="flex gap-2 w-full sm:w-auto">
                <Input
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                  placeholder="REVEAL20"
                  className="font-mono w-full sm:w-40"
                />
                <Button 
                  onClick={handleApplyDiscount} 
                  disabled={validatingDiscount}
                  variant="outline"
                >
                  {validatingDiscount ? <Loader2 className="w-4 h-4 animate-spin" /> : t('common.apply')}
                </Button>
              </div>
            )}
          </div>
        </div>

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
        <div className="grid md:grid-cols-3 gap-6">
          {planIds.map((planId) => {
            const isPopular = planId === popularPlan;
            const isCurrentPlan = subscription?.plan === planId && subscription?.status === 'active';
            const basePrice = billingCycle === 'yearly'
              ? pricing[planId as keyof typeof pricing].yearly
              : pricing[planId as keyof typeof pricing].monthly;
            const finalPrice = calculateDiscountedPrice(basePrice);
            const hasDiscount = appliedDiscount && finalPrice < basePrice;
            const features = (translations as any)?.billing?.planFeatures?.[planFeaturesKey[planId]] || [];

            return (
              <div
                key={planId}
                className={`relative bg-white rounded-2xl border-2 p-6 transition-all ${
                  isPopular ? 'border-indigo-500 shadow-xl shadow-indigo-500/10' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs font-bold px-4 py-1 rounded-full shadow-lg">
                      {t('billing.mostPopular').toUpperCase()}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-3 mb-4">
                  <div className={`p-3 rounded-xl ${isPopular ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-600'}`}>
                    {planIcons[planId]}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{t(`billing.plans.${planId}`)}</h3>
                    <p className="text-sm text-gray-500">{t(`billing.planDescriptions.${planId}`)}</p>
                  </div>
                </div>

                <div className="mb-6">
                  {hasDiscount && (
                    <span className="text-lg text-gray-400 line-through mr-2">
                      {formatCurrencyAmount(basePrice, selectedCurrency)}
                    </span>
                  )}
                  <span className="text-4xl font-bold text-gray-900">
                    {formatCurrencyAmount(finalPrice, selectedCurrency)}
                  </span>
                  <span className="text-gray-500">/{billingCycle === 'yearly' ? t('billing.perYear').slice(1) : t('billing.perMonth').slice(1)}</span>
                </div>

                <ul className="space-y-3 mb-6">
                  {Array.isArray(features) && features.map((feature: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-600">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  onClick={() => handleSubscribe(planId)}
                  disabled={isCurrentPlan || processing === planId}
                  className={`w-full h-12 font-semibold ${
                    isCurrentPlan
                      ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                      : isPopular
                      ? ''
                      : 'bg-gray-900 hover:bg-gray-800'
                  }`}
                  variant={isCurrentPlan ? 'outline' : 'default'}
                >
                  {processing === planId ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      {t('billing.processingPayment')}
                    </>
                  ) : isCurrentPlan ? (
                    t('billing.currentPlan')
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" />
                      {t('billing.subscribe')}
                    </>
                  )}
                </Button>
              </div>
            );
          })}
        </div>

        {/* Payment History */}
        {payments.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">{t('billing.paymentHistory')}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.date')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.description')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.amount')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(payment.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {payment.description || t('billing.subscriptionPayment')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrencyAmount(parseFloat(payment.amount), payment.currency as CurrencyCode)}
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
        <div className="bg-gray-50 rounded-2xl p-6">
          <h3 className="font-semibold text-gray-900 mb-4">{t('billing.paymentMethods')}</h3>
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-12 h-8 bg-white rounded-lg border flex items-center justify-center">
                <span className="text-blue-600 font-bold text-xs">VISA</span>
              </div>
              <span className="text-sm text-gray-600">Visa</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-12 h-8 bg-white rounded-lg border flex items-center justify-center">
                <span className="text-orange-500 font-bold text-xs">MC</span>
              </div>
              <span className="text-sm text-gray-600">Mastercard</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-12 h-8 bg-white rounded-lg border flex items-center justify-center">
                <span className="text-green-600 font-bold text-xs">EFT</span>
              </div>
              <span className="text-sm text-gray-600">Instant EFT</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-12 h-8 bg-white rounded-lg border flex items-center justify-center">
                <span className="text-purple-600 font-bold text-xs">OZOW</span>
              </div>
              <span className="text-sm text-gray-600">Ozow</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-4">
            {t('billing.securePayment')} PayFast. {t('settings.email')}.
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
