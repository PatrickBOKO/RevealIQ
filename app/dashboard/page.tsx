'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/layout/main-layout';
import KpiCard from '@/components/dashboard/kpi-card';
import RevenueChart from '@/components/dashboard/revenue-chart';
import PipelineChart from '@/components/dashboard/pipeline-chart';
import SourceChart from '@/components/dashboard/source-chart';
import FollowupList from '@/components/dashboard/followup-list';
import GoalProgress from '@/components/dashboard/goal-progress';
import { DashboardMetrics, MonthlyRevenue, PipelineStage, Deal } from '@/types';
import {
  DollarSign,
  TrendingUp,
  Trophy,
  Target,
  Users,
  Percent,
  Bell,
  Briefcase,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from '@/contexts/language-context';

export default function DashboardPage() {
  const { t } = useTranslation();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [chartData, setChartData] = useState<{
    monthlyRevenue: MonthlyRevenue[];
    pipelineByStage: PipelineStage[];
    dealsBySource: { name: string; value: number }[];
  } | null>(null);
  const [followups, setFollowups] = useState<(Deal & { daysOverdue?: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [metricsRes, chartsRes, followupsRes] = await Promise.all([
        fetch('/api/dashboard/metrics'),
        fetch('/api/dashboard/charts'),
        fetch('/api/dashboard/followups'),
      ]);

      if (metricsRes.ok) setMetrics(await metricsRes.json());
      if (chartsRes.ok) setChartData(await chartsRes.json());
      if (followupsRes.ok) setFollowups(await followupsRes.json());
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogFollowup = async (dealId: string) => {
    try {
      const res = await fetch(`/api/deals/${dealId}/log-followup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: 'Quick follow-up logged from dashboard' }),
      });

      if (res.ok) {
        toast.success(t('followups.logFollowup') + ' ✓');
        fetchData();
      }
    } catch (error) {
      toast.error(t('errors.generic'));
    }
  };

  if (loading) {
    return (
      <MainLayout title={t('dashboard.title')} subtitle={t('dashboard.subtitle')}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout title={t('dashboard.title')} subtitle={t('dashboard.subtitle')}>
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <KpiCard
            title={t('dashboard.pipelineValue')}
            value={metrics?.totalPipelineValue ?? 0}
            format="currency"
            icon={DollarSign}
            color="indigo"
          />
          <KpiCard
            title={t('dashboard.revenueForecast')}
            value={metrics?.forecastRevenue ?? 0}
            format="currency"
            icon={TrendingUp}
            color="purple"
          />
          <KpiCard
            title={t('dashboard.ytdRevenue')}
            value={metrics?.ytdRevenue ?? 0}
            format="currency"
            icon={Trophy}
            color="green"
          />
          <KpiCard
            title={t('dashboard.winRate')}
            value={metrics?.winRate ?? 0}
            format="percent"
            icon={Percent}
            color="blue"
          />
        </div>

        {/* Secondary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <KpiCard
            title={t('dashboard.dealsWon')}
            value={metrics?.dealsWon ?? 0}
            icon={Trophy}
            color="green"
          />
          <KpiCard
            title={t('dashboard.activeLeads')}
            value={metrics?.leadCount ?? 0}
            icon={Users}
            color="orange"
          />
          <KpiCard
            title={t('dashboard.avgDealValue')}
            value={metrics?.avgDealValue ?? 0}
            format="currency"
            icon={Briefcase}
            color="purple"
          />
          <KpiCard
            title={t('dashboard.followupsNeeded')}
            value={metrics?.followUpCount ?? 0}
            icon={Bell}
            color="red"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
          <RevenueChart data={chartData?.monthlyRevenue ?? []} />
          <PipelineChart data={chartData?.pipelineByStage ?? []} />
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          <SourceChart data={chartData?.dealsBySource ?? []} />
          <GoalProgress />
          <FollowupList deals={followups} onLogFollowup={handleLogFollowup} />
        </div>
      </div>
    </MainLayout>
  );
}