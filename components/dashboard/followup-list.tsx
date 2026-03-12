'use client';

import { Deal } from '@/types';
import { formatCurrency, getDaysAgo, getStageColor } from '@/lib/utils';
import { Clock, Phone, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useTranslation } from '@/contexts/language-context';

interface FollowupListProps {
  deals: (Deal & { daysOverdue?: number })[];
  onLogFollowup?: (dealId: string) => void;
}

export default function FollowupList({ deals, onLogFollowup }: FollowupListProps) {
  const { t } = useTranslation();
  const safeDeals = deals ?? [];

  if (safeDeals.length === 0) {
    return (
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.followupsNeeded')}</h3>
            <p className="text-sm text-gray-500">{t('followups.subtitle')}</p>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-gray-400">
          <Clock className="w-12 h-12 mb-3" />
          <p className="text-sm">{t('followups.noFollowups')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.followupsNeeded')}</h3>
          <p className="text-sm text-gray-500">{safeDeals.length} {t('followups.subtitle').toLowerCase()}</p>
        </div>
        <Link href="/followups">
          <Button variant="outline" size="sm">{t('common.viewAll')}</Button>
        </Link>
      </div>
      <div className="space-y-3 max-h-72 overflow-y-auto">
        {safeDeals.slice(0, 5).map((deal) => (
          <div
            key={deal.id}
            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">{deal.name}</p>
              <div className="flex items-center gap-3 mt-1">
                {deal.organization && (
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <Building2 className="w-3 h-3" />
                    {deal.organization.companyName}
                  </span>
                )}
                <span className={`text-xs px-2 py-0.5 rounded-full ${getStageColor(deal.stage)}`}>
                  {deal.stage}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 ml-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{formatCurrency(deal.value)}</p>
                <p className="text-xs text-red-600">
                  {t('time.daysAgo', { count: deal.daysOverdue ?? getDaysAgo(deal.lastContactDate) })}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onLogFollowup?.(deal.id)}
                className="flex-shrink-0"
              >
                <Phone className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
