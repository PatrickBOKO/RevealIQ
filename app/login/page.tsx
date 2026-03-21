'use client';

import { useState, useEffect } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mail, Lock, TrendingUp, ArrowRight, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from '@/contexts/language-context';

export default function LoginPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const { t } = useTranslation();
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
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        toast.error(t('auth.invalidCredentials'));
      } else {
        toast.success(t('auth.welcomeBack') + '!');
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
      {/* Left side - Branding (hidden on mobile, shown on lg+) */}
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
            <span className="text-sm text-white/90">AI-Powered Revenue Intelligence</span>
          </div>
          
          <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight">
            Revenue Intelligence,<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 to-purple-200">Revealed.</span>
          </h1>
          <p className="text-lg text-indigo-100/90 max-w-lg leading-relaxed">
            Transform scattered data into a decision engine. Know exactly how much money will come in, which prospects are hot, and who needs follow-up.
          </p>
          
          <div className="grid grid-cols-2 gap-4 pt-4 max-w-md">
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-5 border border-white/10">
              <div className="text-3xl font-bold text-white">87%</div>
              <div className="text-sm text-indigo-200 mt-1">Forecast Accuracy</div>
            </div>
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-5 border border-white/10">
              <div className="text-3xl font-bold text-white">2.5x</div>
              <div className="text-sm text-indigo-200 mt-1">Revenue Growth</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-sm text-indigo-200/80">
          © 2026 RevealIQ. All rights reserved. Powered by{' '}
          <a href="https://h-networks.space" target="_blank" rel="noopener noreferrer" className="underline hover:text-white transition-colors">
            H-Networks Solutions
          </a>
        </div>
      </div>

      {/* Right side - Login Form */}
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
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">{t('auth.welcomeBack')}</h2>
              <p className="text-gray-500">{t('auth.signInSubtitle')}</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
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
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">{t('auth.password')}</label>
                  <Link href="/forgot-password" className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">
                    {t('auth.forgotPassword')}
                  </Link>
                </div>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  icon={<Lock className="w-4 h-4" />}
                  required
                  className="h-12"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all"
                disabled={loading}
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    {t('auth.signIn')}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-500">
                {t('auth.noAccount')}{' '}
                <Link href="/signup" className="text-indigo-600 hover:text-indigo-700 font-semibold">
                  {t('auth.createAccount')}
                </Link>
              </p>
            </div>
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
