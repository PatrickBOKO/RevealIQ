'use client';

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { PipelineStage } from '@/types';
import { useTranslation } from '@/contexts/language-context';

interface PipelineChartProps {
  data: PipelineStage[];
}

const COLORS = ['#60B5FF', '#8b5cf6', '#f59e0b', '#f97316', '#22c55e', '#ef4444'];

export default function PipelineChart({ data }: PipelineChartProps) {
  const { t } = useTranslation();
  const safeData = data ?? [];

  const formatCurrency = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value}`;
  };

  return (
    <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.pipelineByStage')}</h3>
        <p className="text-sm text-gray-500">{t('pipeline.value')}</p>
      </div>
      <div className="h-56 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={safeData} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
            <XAxis
              type="number"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#6b7280' }}
              tickFormatter={formatCurrency}
            />
            <YAxis
              type="category"
              dataKey="stage"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#374151' }}
              width={90}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
              formatter={(value: number, name: string, props: any) => [
                `${formatCurrency(value)} (${props?.payload?.count ?? 0})`,
                t('pipeline.value'),
              ]}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]}>
              {safeData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}