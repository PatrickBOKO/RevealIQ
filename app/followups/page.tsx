'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Deal } from '@/types';
import { formatCurrency, getStageColor } from '@/lib/utils';
import { useTranslation } from '@/contexts/language-context';
import { getWhatsAppLink } from '@/lib/whatsapp';
import { Clock, Phone, Building2, AlertTriangle, CheckCircle, Calendar, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function FollowupsPage() {
  const { t } = useTranslation();
  const [followups, setFollowups] = useState<(Deal & { daysOverdue?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'all' | 'today' | 'week' | 'overdue'>('all');

  useEffect(() => {
    fetchFollowups();
  }, [view]);

  const fetchFollowups = async () => {
    try {
      const res = await fetch(`/api/dashboard/followups?view=${view}`);
      if (res.ok) setFollowups(await res.json());
    } catch (error) {
      console.error('Error fetching follow-ups:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogFollowup = async (dealId: string) => {
    try {
      const res = await fetch(`/api/deals/${dealId}/log-followup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: 'Follow-up completed' }),
      });

      if (res.ok) {
        toast.success(t('followups.logFollowup') + ' ✓');
        fetchFollowups();
      }
    } catch (error) {
      toast.error(t('errors.generic'));
    }
  };

  const getUrgencyColor = (days: number) => {
    if (days > 14) return 'bg-red-100 text-red-800 border-red-200';
    if (days > 10) return 'bg-orange-100 text-orange-800 border-orange-200';
    return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  };

  const tabs = [
    { key: 'all', label: t('common.all'), icon: Clock },
    { key: 'today', label: t('followups.urgent'), icon: AlertTriangle },
    { key: 'week', label: t('followups.thisWeek'), icon: Calendar },
    { key: 'overdue', label: t('followups.overdue'), icon: AlertTriangle },
  ];

  return (
    <MainLayout title={t('followups.title')} subtitle={t('followups.subtitle')}>
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <Button
              key={tab.key}
              variant={view === tab.key ? 'default' : 'outline'}
              onClick={() => setView(tab.key as any)}
              className="flex items-center gap-1.5 text-sm"
              size="sm"
            >
              <tab.icon className="w-4 h-4" />
              <span className="hidden xs:inline sm:inline">{tab.label}</span>
            </Button>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>
          ) : followups.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('followups.allCaughtUp')}</h3>
              <p className="text-gray-500">{t('followups.noFollowups')}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {followups.map((deal) => (
                <div
                  key={deal.id}
                  className="p-3 sm:p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className={`px-2.5 py-1 rounded-lg border flex-shrink-0 ${getUrgencyColor(deal.daysOverdue ?? 0)}`}>
                      <span className="text-sm font-semibold">{deal.daysOverdue ?? 0}d</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 truncate">{deal.name}</h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {deal.organization && (
                          <span className="text-sm text-gray-500 flex items-center gap-1">
                            <Building2 className="w-3 h-3" />{deal.organization.companyName}
                          </span>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full ${getStageColor(deal.stage)}`}>{deal.stage}</span>
                      </div>
                      <div className="flex items-center justify-between mt-2 sm:hidden">
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{formatCurrency(deal.value)}</p>
                          <p className="text-xs text-gray-500">{deal.probability}%</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {deal.contact?.whatsapp && (
                            <a
                              href={getWhatsAppLink(deal.contact.whatsapp)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-medium hover:bg-green-100 transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <Button onClick={() => handleLogFollowup(deal.id)} size="sm" className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5" />
                            {t('followups.logFollowup')}
                          </Button>
                        </div>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-4 flex-shrink-0">
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{formatCurrency(deal.value)}</p>
                        <p className="text-sm text-gray-500">{deal.probability}% {t('pipeline.probability').toLowerCase()}</p>
                      </div>
                      {deal.contact?.whatsapp && (
                        <a
                          href={getWhatsAppLink(deal.contact.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          WhatsApp
                        </a>
                      )}
                      <Button onClick={() => handleLogFollowup(deal.id)} className="flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        {t('followups.logFollowup')}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
