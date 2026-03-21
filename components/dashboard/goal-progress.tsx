'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/utils';
import { Target, Edit2, Check, X, TrendingUp, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import { useGoals } from '@/hooks/use-realtime-data';
import { useWorkspace } from '@/contexts/workspace-context';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function GoalProgress() {
  const { currentWorkspace } = useWorkspace();
  const { goalData: data, isLoading: loading, mutate } = useGoals(currentWorkspace?.id);
  const [editing, setEditing] = useState(false);
  const [goalValue, setGoalValue] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.goal) {
      setGoalValue(data.goal.targetValue);
    }
  }, [data]);

  const handleSaveGoal = async () => {
    if (!goalValue || isNaN(parseFloat(goalValue))) {
      toast.error('Please enter a valid goal amount');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetValue: parseFloat(goalValue),
          month: data?.month,
          year: data?.year,
          type: 'monthly',
          workspaceId: currentWorkspace?.id,
        }),
      });

      if (res.ok) {
        toast.success('Goal saved!');
        setEditing(false);
        mutate();
      } else {
        toast.error('Failed to save goal');
      }
    } catch (error) {
      toast.error('Failed to save goal');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-4" />
        <div className="h-32 bg-gray-100 rounded" />
      </div>
    );
  }

  const hasGoal = data?.goal !== null;
  const progress = Math.min(data?.progress || 0, 100);
  const projectedProgress = data?.goal
    ? Math.min((data.totalProjected / parseFloat(data.goal.targetValue)) * 100, 150)
    : 0;

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
            <Target className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Goal Progress</h3>
            <p className="text-xs text-gray-500">
              {MONTH_NAMES[(data?.month || 1) - 1]} {data?.year}
            </p>
          </div>
        </div>
        {!editing && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setEditing(true)}
            className="text-gray-500 hover:text-gray-700"
          >
            <Edit2 className="w-4 h-4" />
          </Button>
        )}
      </div>

      {editing ? (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Monthly Revenue Goal
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <Input
                  type="number"
                  value={goalValue}
                  onChange={(e) => setGoalValue(e.target.value)}
                  className="pl-7"
                  placeholder="50000"
                />
              </div>
              <Button onClick={handleSaveGoal} disabled={saving} size="icon">
                <Check className="w-4 h-4" />
              </Button>
              <Button variant="outline" onClick={() => setEditing(false)} size="icon">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      ) : hasGoal ? (
        <div className="space-y-4">
          {/* Progress bar */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">Current: {formatCurrency(data?.currentRevenue || 0)}</span>
              <span className="font-medium text-gray-900">
                Goal: {formatCurrency(parseFloat(data?.goal?.targetValue || '0'))}
              </span>
            </div>
            <div className="h-4 bg-gray-100 rounded-full overflow-hidden relative">
              {/* Projected bar (lighter) */}
              <div
                className="absolute inset-y-0 left-0 bg-amber-200 transition-all duration-500"
                style={{ width: `${Math.min(projectedProgress, 100)}%` }}
              />
              {/* Actual progress bar */}
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                <Award className="w-3 h-3" />
                Achieved
              </div>
              <p className="text-lg font-bold text-gray-900">
                {progress.toFixed(1)}%
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                <TrendingUp className="w-3 h-3" />
                Projected
              </div>
              <p className="text-lg font-bold text-gray-900">
                {projectedProgress.toFixed(1)}%
              </p>
            </div>
          </div>

          {/* Forecast detail */}
          <div className="text-sm text-gray-600 bg-blue-50 rounded-lg p-3 border border-blue-100">
            <span className="font-medium text-blue-800">Forecast:</span>{' '}
            {formatCurrency(data?.forecastRevenue || 0)} expected from pipeline
          </div>

          {/* Goal status message */}
          {progress >= 100 ? (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 rounded-lg p-3 border border-green-100">
              <Award className="w-5 h-5" />
              <span className="font-medium">Goal achieved! 🎉</span>
            </div>
          ) : projectedProgress >= 100 ? (
            <div className="flex items-center gap-2 text-amber-600 bg-amber-50 rounded-lg p-3 border border-amber-100">
              <TrendingUp className="w-5 h-5" />
              <span className="font-medium">On track to hit your goal!</span>
            </div>
          ) : (
            <div className="text-sm text-gray-500">
              Need {formatCurrency(
                parseFloat(data?.goal?.targetValue || '0') - (data?.currentRevenue || 0)
              )}{' '}
              more to reach your goal
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-6">
          <Target className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">No goal set for this month</p>
          <Button onClick={() => setEditing(true)}>
            Set Monthly Goal
          </Button>
        </div>
      )}
    </div>
  );
}
