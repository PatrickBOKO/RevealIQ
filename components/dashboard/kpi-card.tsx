'use client';

import { useEffect, useState, useRef } from 'react';
import { cn, formatCurrency } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: number;
  format?: 'currency' | 'number' | 'percent';
  icon: LucideIcon;
  trend?: { value: number; isPositive: boolean };
  color: 'indigo' | 'green' | 'orange' | 'purple' | 'blue' | 'red';
}

const colorClasses = {
  indigo: {
    bg: 'bg-gradient-to-br from-indigo-50 to-indigo-100/50',
    icon: 'text-indigo-600',
    glow: 'shadow-indigo-500/10',
  },
  green: {
    bg: 'bg-gradient-to-br from-emerald-50 to-emerald-100/50',
    icon: 'text-emerald-600',
    glow: 'shadow-emerald-500/10',
  },
  orange: {
    bg: 'bg-gradient-to-br from-orange-50 to-amber-100/50',
    icon: 'text-orange-600',
    glow: 'shadow-orange-500/10',
  },
  purple: {
    bg: 'bg-gradient-to-br from-purple-50 to-purple-100/50',
    icon: 'text-purple-600',
    glow: 'shadow-purple-500/10',
  },
  blue: {
    bg: 'bg-gradient-to-br from-blue-50 to-blue-100/50',
    icon: 'text-blue-600',
    glow: 'shadow-blue-500/10',
  },
  red: {
    bg: 'bg-gradient-to-br from-red-50 to-rose-100/50',
    icon: 'text-red-600',
    glow: 'shadow-red-500/10',
  },
};

export default function KpiCard({ title, value, format = 'number', icon: Icon, trend, color }: KpiCardProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const duration = 1000;
    const steps = 30;
    const stepValue = value / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(stepValue * step, value);
      setDisplayValue(current);

      if (step >= steps) {
        clearInterval(timer);
        setDisplayValue(value);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value, isVisible]);

  const formatValue = (val: number) => {
    if (format === 'currency') return formatCurrency(val);
    if (format === 'percent') return `${Math.round(val)}%`;
    return Math.round(val).toLocaleString();
  };

  const colors = colorClasses[color];

  return (
    <div
      ref={ref}
      className={cn(
        'bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100',
        'hover:shadow-lg hover:shadow-gray-200/50 transition-all duration-300',
        'hover:-translate-y-0.5'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <p className="text-xs md:text-sm font-medium text-gray-500 truncate">{title}</p>
          <p className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-900 truncate">
            {formatValue(displayValue)}
          </p>
          {trend && (
            <div className={cn(
              'inline-flex items-center gap-1 text-xs md:text-sm font-semibold px-2 py-0.5 rounded-full',
              trend.isPositive 
                ? 'bg-emerald-50 text-emerald-700' 
                : 'bg-red-50 text-red-700'
            )}>
              <span>{trend.isPositive ? '↑' : '↓'}</span>
              <span>{trend.value}%</span>
            </div>
          )}
        </div>
        <div className={cn(
          'p-2.5 md:p-3 rounded-xl flex-shrink-0',
          colors.bg,
          'shadow-lg',
          colors.glow
        )}>
          <Icon className={cn('w-5 h-5 md:w-6 md:h-6', colors.icon)} />
        </div>
      </div>
    </div>
  );
}
