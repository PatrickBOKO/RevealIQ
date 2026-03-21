'use client';

import { useState, useEffect } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/contexts/language-context';
import { Mail, Lock, User, TrendingUp, ArrowRight, Check, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

const features = [
  'Revenue forecasting with AI accuracy',
  'Intelligent follow-up reminders',
  'Import your existing data in minutes',
  'Visual pipeline management',
];

export default function SignupPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/dashboard');
    }
  }, [status, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || t('errors.failedToCreateAccount'));
        return;
      }

      // Auto sign in after successful signup
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        toast.error(t('errors.accountCreatedSignInFailed'));
        router.push('/login');
      } else {
        toast.success(t('auth.accountCreated'));
        router.replace('/dashboard');
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (status === 'authenticated') {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800 p-8 xl:p-12 flex-col justify-between relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIyIi8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
        
        {/* Gradient orbs */}
        <div className="absolute top-20 right-20 w-72 h-72 bg-purple-400/30 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-xl rounded-xl flex items-center justify-center shadow-lg">
              <TrendingUp className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-white tracking-tight">RevealIQ</span>
          </div>
        </div>
        
        <div className="relative z-10 space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-xl rounded-full">
            <Sparkles className="w-4 h-4 text-yellow-300" />
            <span className="text-sm text-white/90">Start Free • No Credit Card Required</span>
          </div>
          
          <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight">
            Start Your Revenue<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 to-purple-200">Intelligence Journey</span>
          </h1>
          <p className="text-lg text-indigo-100/90 max-w-lg leading-relaxed">
            Join thousands of businesses who have transformed their sales pipeline with clear visibility into revenue forecasts.
          </p>
          
          <ul className="space-y-4 pt-2">
            {features.map((feature, index) => (
              <li key={index} className="flex items-center gap-3">
                <div className="w-6 h-6 bg-green-400/20 backdrop-blur rounded-full flex items-center justify-center flex-shrink-0">
                  <Check className="w-4 h-4 text-green-300" />
                </div>
                <span className="text-indigo-100">{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-sm text-indigo-200/80">
          © 2026 RevealIQ. All rights reserved. Powered by{' '}
          <a href="https://h-networks.space" target="_blank" rel="noopener noreferrer" className="underline hover:text-white transition-colors">
            H-Networks Solutions
          </a>
        </div>
      </div>

      {/* Right side - Signup Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-8 bg-gradient-to-br from-slate-50 to-white min-h-screen lg:min-h-0">
        <div className="w-full max-w-md">
          {/* Mobile header */}
          <div className="lg:hidden flex flex-col items-center mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-4">
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">RevealIQ</span>
            <p className="text-sm text-gray-500 mt-1">Revenue Intelligence Platform</p>
          </div>

          {/* Form card */}
          <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-6 sm:p-8 border border-gray-100">
            <div className="space-y-2 mb-6 text-center lg:text-left">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">{t('auth.createAccount')}</h2>
              <p className="text-gray-500">{t('auth.signUpSubtitle')}</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('auth.name')}</label>
                <Input
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  icon={<User className="w-4 h-4" />}
                  required
                  className="h-12"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('auth.email')}</label>
                <Input
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  icon={<Mail className="w-4 h-4" />}
                  required
                  className="h-12"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('auth.password')}</label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  icon={<Lock className="w-4 h-4" />}
                  required
                  minLength={6}
                  className="h-12"
                />
                <p className="text-xs text-gray-400">{t('settings.passwordRequirements')}</p>
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all mt-2"
                disabled={loading}
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    {t('auth.createAccount')}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-500">
                {t('auth.haveAccount')}{' '}
                <Link href="/login" className="text-indigo-600 hover:text-indigo-700 font-semibold">
                  {t('auth.signIn')}
                </Link>
              </p>
            </div>
          </div>

          {/* Mobile feature list */}
          <div className="lg:hidden mt-8 space-y-3">
            {features.slice(0, 2).map((feature, index) => (
              <div key={index} className="flex items-center gap-3 text-sm text-gray-600">
                <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-green-600" />
                </div>
                {feature}
              </div>
            ))}
          </div>

          {/* Mobile footer */}
          <p className="lg:hidden mt-8 text-center text-xs text-gray-400">
            © 2026 RevealIQ. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
