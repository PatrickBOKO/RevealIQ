'use client';

import { useState, useEffect } from 'react';
import { useWorkspace, WorkspaceUsage } from '@/contexts/workspace-context';
import { useRouter } from 'next/navigation';
import { TrendingUp, Users, Building2, Briefcase, ArrowRight, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

function UsageBar({ used, limit, color = 'indigo' }: { used: number; limit: number; color?: string }) {
  const pct = limit === Infinity || limit === 0 ? 0 : Math.min(100, Math.round((used / limit) * 100));
  const isNearLimit = pct >= 80;
  const isAtLimit = pct >= 100;

  const barColor = isAtLimit
    ? 'bg-red-500'
    : isNearLimit
    ? 'bg-amber-500'
    : `bg-${color}-500`;

  return (
    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
        style={{ width: `${limit === Infinity ? 0 : pct}%` }}
      />
    </div>
  );
}

function UsageRow({
  icon: Icon,
  label,
  used,
  limit,
  color,
}: {
  icon: React.ElementType;
  label: string;
  used: number;
  limit: number;
  color: string;
}) {
  const isUnlimited = limit === Infinity;
  const isAtLimit = !isUnlimited && used >= limit;
  const isNearLimit = !isUnlimited && used / limit >= 0.8;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2 text-gray-600">
          <Icon className="w-3.5 h-3.5" />
          <span>{label}</span>
        </div>
        <span className={`font-medium tabular-nums ${isAtLimit ? 'text-red-600' : isNearLimit ? 'text-amber-600' : 'text-gray-700'}`}>
          {used.toLocaleString()}
          {!isUnlimited && (
            <span className="text-gray-400 font-normal"> / {limit.toLocaleString()}</span>
          )}
          {isUnlimited && <span className="text-gray-400 font-normal"> / ∞</span>}
        </span>
      </div>
      <UsageBar used={used} limit={limit} color={color} />
    </div>
  );
}

export default function WorkspaceUsageWidget() {
  const { currentWorkspace, fetchUsage, planTier } = useWorkspace();
  const router = useRouter();
  const [usage, setUsage] = useState<WorkspaceUsage | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!currentWorkspace) return;
    let cancelled = false;
    setLoading(true);
    fetchUsage(currentWorkspace.id).then((data) => {
      if (!cancelled) {
        setUsage(data);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [currentWorkspace?.id]);

  if (!currentWorkspace) return null;

  const showUpgradeCTA = planTier === 'free' || planTier === 'starter';

  const atLimitItems = usage
    ? Object.entries(usage.usage).filter(([, v]) => v.limit !== Infinity && v.used >= v.limit)
    : [];

  const nearLimitItems = usage
    ? Object.entries(usage.usage).filter(([, v]) => v.limit !== Infinity && v.used / v.limit >= 0.8 && v.used < v.limit)
    : [];

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-indigo-500" />
          <h3 className="text-sm font-semibold text-gray-800">Workspace Usage</h3>
        </div>
        <span className="text-xs font-medium capitalize bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
          {planTier}
        </span>
      </div>

      <div className="px-5 py-4 space-y-4">
        {loading || !usage ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between">
                  <div className="h-4 w-20 bg-gray-100 rounded" />
                  <div className="h-4 w-12 bg-gray-100 rounded" />
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <UsageRow icon={Users} label="Contacts" used={usage.usage.contacts.used} limit={usage.usage.contacts.limit} color="indigo" />
            <UsageRow icon={Briefcase} label="Deals" used={usage.usage.deals.used} limit={usage.usage.deals.limit} color="violet" />
            <UsageRow icon={Building2} label="Organizations" used={usage.usage.organizations.used} limit={usage.usage.organizations.limit} color="blue" />
            <UsageRow icon={Users} label="Members" used={usage.usage.members.used} limit={usage.usage.members.limit} color="emerald" />
          </>
        )}

        {atLimitItems.length > 0 && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm">
            <p className="text-red-700 font-medium">
              {atLimitItems.length === 1
                ? `You've reached your ${atLimitItems[0][0]} limit.`
                : `You've reached limits for ${atLimitItems.map(([k]) => k).join(', ')}.`}
            </p>
            <p className="text-red-500 text-xs mt-0.5">Upgrade your plan to add more.</p>
          </div>
        )}

        {nearLimitItems.length > 0 && atLimitItems.length === 0 && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm">
            <p className="text-amber-700 font-medium">
              Approaching limit on {nearLimitItems.map(([k]) => k).join(', ')}.
            </p>
            <p className="text-amber-500 text-xs mt-0.5">Consider upgrading soon.</p>
          </div>
        )}

        {showUpgradeCTA && (
          <div className="pt-1">
            <Button
              size="sm"
              className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs"
              onClick={() => router.push('/billing')}
            >
              <Zap className="w-3.5 h-3.5 mr-1.5" />
              Upgrade for more capacity
              <ArrowRight className="w-3.5 h-3.5 ml-auto" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
