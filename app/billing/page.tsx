'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import MainLayout from '@/components/layout/main-layout';
import { formatDate } from '@/lib/utils';
import { CURRENCIES, CURRENCY_OPTIONS, getPriceInCurrency, formatCurrencyValue } from '@/lib/currency';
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
  const { t, language } = useTranslation();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [isConfigured, setIsConfigured] = useState(false);
  const [showTestInfo, setShowTestInfo] = useState(false);
  const [currency, setCurrency] = useState('USD');
  const [discountCode, setDiscountCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState<{ type: string; value: number; code: string } | null>(null);
  const [applyingDiscount, setApplyingDiscount] = useState(false);

  const lang = (language as 'en' | 'fr' | 'es') || 'en';

  useEffect(() => {
    const saved = localStorage.getItem('revealiq-currency');
    if (saved && CURRENCIES[saved]) setCurrency(saved);
    fetchData();
    const status = searchParams.get('status');
    if (status === 'success') toast.success(lang === 'fr' ? 'Paiement réussi !' : lang === 'es' ? '¡Pago exitoso!' : 'Payment submitted!');
    else if (status === 'cancelled') toast.error(lang === 'fr' ? 'Paiement annulé.' : lang === 'es' ? 'Pago cancelado.' : 'Payment was cancelled.');
  }, [searchParams]);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/payments', { credentials: 'include' });
      const data = await res.json();
      setSubscription(data.subscription);
      setPayments(data.payments || []);
      setPlans(data.plans || {});
      setIsConfigured(data.isConfigured);
    } catch {
      toast.error(lang === 'fr' ? 'Erreur de chargement' : lang === 'es' ? 'Error de carga' : 'Failed to load billing');
    } finally {
      setLoading(false);
    }
  };

  const handleCurrencyChange = (code: string) => {
    setCurrency(code);
    localStorage.setItem('revealiq-currency', code);
  };

  const applyDiscount = async () => {
    if (!discountCode.trim()) return;
    setApplyingDiscount(true);
    try {
      const res = await fetch(`/api/discounts/validate?code=${encodeURIComponent(discountCode.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setDiscountApplied({ type: data.type, value: parseFloat(data.value), code: data.code });
        toast.success(lang === 'fr' ? 'Code de réduction appliqué !' : lang === 'es' ? '¡Código de descuento aplicado!' : 'Discount code applied!');
      } else {
        toast.error(lang === 'fr' ? 'Code invalide' : lang === 'es' ? 'Código inválido' : 'Invalid discount code');
        setDiscountApplied(null);
      }
    } catch {
      toast.error(lang === 'fr' ? 'Erreur de validation' : lang === 'es' ? 'Error de validación' : 'Failed to validate code');
    } finally {
      setApplyingDiscount(false);
    }
  };

  const getDiscountedPrice = (baseUSD: number): number => {
    let price = getPriceInCurrency(baseUSD, currency);
    if (discountApplied) {
      if (discountApplied.type === 'percentage') {
        price = price * (1 - discountApplied.value / 100);
      } else {
        price = Math.max(0, price - getPriceInCurrency(discountApplied.value, currency));
      }
    }
    return Math.round(price);
  };

  const handleSubscribe = async (planId: string) => {
    setProcessing(planId);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ planId, billingCycle, currency, discountCode: discountApplied?.code }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 503) { setShowTestInfo(true); toast.error(data.message || 'Payment gateway not configured'); }
        else toast.error(data.error || 'Failed to initiate payment');
        return;
      }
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
    } catch {
      toast.error('Failed to process payment');
    } finally {
      setProcessing(null);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm(lang === 'fr' ? 'Annuler votre abonnement ?' : lang === 'es' ? '¿Cancelar su suscripción?' : 'Cancel your subscription?')) return;
    try {
      const res = await fetch('/api/payments/cancel', { method: 'POST', credentials: 'include' });
      const data = await res.json();
      if (res.ok) { toast.success(data.message); fetchData(); }
      else toast.error(data.error || 'Failed to cancel');
    } catch { toast.error('Failed to cancel subscription'); }
  };

  const getStatusBadge = (status: string) => {
    const cfg: Record<string, { color: string; icon: React.ReactNode }> = {
      active: { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-3.5 h-3.5" /> },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: <AlertCircle className="w-3.5 h-3.5" /> },
      cancelled: { color: 'bg-red-100 text-red-800', icon: <XCircle className="w-3.5 h-3.5" /> },
      completed: { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-3.5 h-3.5" /> },
      failed: { color: 'bg-red-100 text-red-800', icon: <XCircle className="w-3.5 h-3.5" /> },
    };
    const c = cfg[status] || { color: 'bg-gray-100 text-gray-800', icon: null };
    return (<span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${c.color}`}>{c.icon}{status.charAt(0).toUpperCase() + status.slice(1)}</span>);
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

  const currInfo = CURRENCIES[currency] || CURRENCIES.USD;

  return (
    <MainLayout title={t('billing.title')} subtitle={t('billing.subtitle')}>
      <div className="space-y-8">
        {subscription && subscription.status === 'active' && (
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 text-white">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-indigo-100 text-sm">{t('billing.currentPlan')}</p>
                <h3 className="text-2xl font-bold mt-1">{plans[subscription.plan]?.name || subscription.plan} Plan</h3>
                <p className="text-indigo-100 mt-2">
                  {formatCurrencyValue(subscription.amount, subscription.currency)} / {subscription.billingCycle === 'monthly' ? t('billing.monthly') : t('billing.yearly')}
                </p>
                {subscription.currentPeriodEnd && (
                  <p className="text-indigo-200 text-sm mt-1">{t('billing.renewsOn')} {formatDate(subscription.currentPeriodEnd)}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                {getStatusBadge(subscription.status)}
                <button onClick={handleCancelSubscription} className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors">
                  {t('billing.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}

        {!isConfigured && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-800">{lang === 'fr' ? 'Passerelle de paiement non configurée' : lang === 'es' ? 'Pasarela de pago no configurada' : 'Payment Gateway Not Configured'}</h3>
                <p className="text-amber-700 mt-1 text-sm">{lang === 'fr' ? 'Les identifiants PayFast ne sont pas définis.' : lang === 'es' ? 'Las credenciales de PayFast no están configuradas.' : 'PayFast credentials are not set.'}</p>
                <button onClick={() => setShowTestInfo(!showTestInfo)} className="mt-2 text-amber-700 hover:text-amber-800 text-sm font-medium flex items-center gap-1">
                  <Info className="w-4 h-4" />
                  {showTestInfo ? (lang === 'fr' ? 'Masquer' : lang === 'es' ? 'Ocultar' : 'Hide') : (lang === 'fr' ? 'Afficher' : lang === 'es' ? 'Mostrar' : 'Show')} {lang === 'fr' ? 'les identifiants test' : lang === 'es' ? 'credenciales de prueba' : 'Test Credentials'}
                </button>
                {showTestInfo && (
                  <div className="mt-3 bg-white p-4 rounded-lg border border-amber-200 text-sm">
                    <p className="font-medium text-gray-900">PayFast Sandbox Test Credentials</p>
                    <ul className="mt-2 text-gray-700 space-y-1">
                      <li><strong>Merchant ID:</strong> 10000100</li>
                      <li><strong>Merchant Key:</strong> 46f0cd694581a</li>
                      <li><strong>Passphrase:</strong> jt7NOE43FZPn</li>
                    </ul>
                    <a href="https://sandbox.payfast.co.za" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-sm font-medium">
                      Create Sandbox Account <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">{lang === 'fr' ? 'Devise' : lang === 'es' ? 'Moneda' : 'Currency'}:</span>
            </div>
            <div className="flex gap-1.5">
              {Object.values(CURRENCIES).map((c) => (
                <button
                  key={c.code}
                  onClick={() => handleCurrencyChange(c.code)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${currency === c.code ? 'bg-indigo-600 text-white shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                >
                  {c.symbol} {c.code}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`text-sm ${billingCycle === 'monthly' ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>{t('billing.monthly')}</span>
            <button onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')} className="relative inline-flex h-6 w-11 items-center rounded-full bg-indigo-600 transition-colors">
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${billingCycle === 'yearly' ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
            <span className={`text-sm ${billingCycle === 'yearly' ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
              {t('billing.yearly')} <span className="text-green-600 font-medium">{t('billing.savePercent')}</span>
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Tag className="w-4 h-4 text-gray-500 flex-shrink-0" />
            <span className="text-sm font-medium text-gray-700">{lang === 'fr' ? 'Code de réduction' : lang === 'es' ? 'Código de descuento' : 'Discount Code'}:</span>
            <div className="flex gap-2 flex-1 max-w-md">
              <input
                type="text"
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                placeholder={lang === 'fr' ? 'Entrez le code' : lang === 'es' ? 'Ingrese el código' : 'Enter code'}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 uppercase"
              />
              <button
                onClick={applyDiscount}
                disabled={applyingDiscount || !discountCode.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {applyingDiscount ? <Loader2 className="w-4 h-4 animate-spin" /> : (lang === 'fr' ? 'Appliquer' : lang === 'es' ? 'Aplicar' : 'Apply')}
              </button>
            </div>
            {discountApplied && (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm font-medium">
                  {discountApplied.type === 'percentage' ? `${discountApplied.value}% off` : `${formatCurrencyValue(discountApplied.value, 'USD')} off`}
                </span>
                <button onClick={() => { setDiscountApplied(null); setDiscountCode(''); }} className="text-gray-400 hover:text-gray-600 text-xs underline">
                  {lang === 'fr' ? 'Retirer' : lang === 'es' ? 'Quitar' : 'Remove'}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {Object.values(plans).map((plan) => {
            const isCurrentPlan = subscription?.plan === plan.id && subscription?.status === 'active';
            const basePrice = billingCycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;
            const convertedPrice = getPriceInCurrency(basePrice, currency);
            const finalPrice = getDiscountedPrice(basePrice);
            const hasDiscount = discountApplied && finalPrice < convertedPrice;

            return (
              <div key={plan.id} className={`relative bg-white rounded-2xl border-2 p-6 transition-shadow hover:shadow-lg ${plan.popular ? 'border-indigo-500 shadow-lg' : 'border-gray-200'}`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-indigo-500 text-white text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap">
                      {lang === 'fr' ? 'PLUS POPULAIRE' : lang === 'es' ? 'MÁS POPULAR' : 'MOST POPULAR'}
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
                  {hasDiscount && (
                    <span className="text-lg text-gray-400 line-through mr-2">{formatCurrencyValue(convertedPrice, currency)}</span>
                  )}
                  <span className="text-4xl font-bold text-gray-900">{formatCurrencyValue(finalPrice, currency)}</span>
                  <span className="text-gray-500">/{billingCycle === 'yearly' ? (lang === 'fr' ? 'an' : lang === 'es' ? 'año' : 'year') : (lang === 'fr' ? 'mois' : lang === 'es' ? 'mes' : 'month')}</span>
                  {hasDiscount && (
                    <div className="mt-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        <Tag className="w-3 h-3" />
                        {discountApplied.type === 'percentage' ? `${discountApplied.value}% off` : `${formatCurrencyValue(getPriceInCurrency(discountApplied.value, currency), currency)} off`}
                      </span>
                    </div>
                  )}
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
                  className={`w-full py-3 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${isCurrentPlan ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : plan.popular ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200' : 'bg-gray-900 text-white hover:bg-gray-800'}`}
                >
                  {processing === plan.id ? (<><Loader2 className="w-4 h-4 animate-spin" />{t('common.loading')}</>) : isCurrentPlan ? (t('billing.currentPlan')) : (<><CreditCard className="w-4 h-4" />{t('billing.subscribe')}</>)}
                </button>
              </div>
            );
          })}
        </div>

        {payments.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">{t('billing.paymentHistory')}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{lang === 'fr' ? 'Date' : lang === 'es' ? 'Fecha' : 'Date'}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{lang === 'fr' ? 'Montant' : lang === 'es' ? 'Monto' : 'Amount'}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{lang === 'fr' ? 'Statut' : lang === 'es' ? 'Estado' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(payment.createdAt)}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{payment.description || 'Subscription Payment'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{formatCurrencyValue(payment.amount, payment.currency)}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(payment.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="bg-gray-50 rounded-xl p-6">
          <h3 className="font-semibold text-gray-900 mb-4">{t('billing.paymentMethods')}</h3>
          <div className="flex flex-wrap items-center gap-6">
            {[{ label: 'Visa', color: 'text-blue-600' }, { label: 'MC', color: 'text-orange-500' }, { label: 'EFT', color: 'text-green-600' }, { label: 'OZOW', color: 'text-gray-600' }].map((m) => (
              <div key={m.label} className="flex items-center gap-2">
                <div className="w-12 h-8 bg-white rounded border flex items-center justify-center">
                  <span className={`${m.color} font-bold text-xs`}>{m.label}</span>
                </div>
                <span className="text-sm text-gray-600">{m.label}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-4">
            {lang === 'fr' ? 'Tous les paiements sont traités de manière sécurisée via PayFast.' : lang === 'es' ? 'Todos los pagos se procesan de forma segura a través de PayFast.' : 'All payments are processed securely through PayFast.'}
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
