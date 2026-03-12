'use client';

import { useState } from 'react';
import { Deal } from '@/types';
import { formatCurrency, getStageColor, getPriorityColor, getDaysAgo } from '@/lib/utils';
import { useTranslation } from '@/contexts/language-context';
import { Building2, User, Calendar, AlertTriangle, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';

const STAGES = ['Lead', 'Qualified', 'Demo', 'Proposal', 'Closed Won', 'Closed Lost'];

const STAGE_COLORS: Record<string, { bg: string; border: string; header: string }> = {
  'Lead': { bg: 'bg-slate-50', border: 'border-slate-200', header: 'bg-slate-100 text-slate-700' },
  'Qualified': { bg: 'bg-blue-50', border: 'border-blue-200', header: 'bg-blue-100 text-blue-700' },
  'Demo': { bg: 'bg-purple-50', border: 'border-purple-200', header: 'bg-purple-100 text-purple-700' },
  'Proposal': { bg: 'bg-amber-50', border: 'border-amber-200', header: 'bg-amber-100 text-amber-700' },
  'Closed Won': { bg: 'bg-emerald-50', border: 'border-emerald-200', header: 'bg-emerald-100 text-emerald-700' },
  'Closed Lost': { bg: 'bg-red-50', border: 'border-red-200', header: 'bg-red-100 text-red-700' },
};

interface KanbanBoardProps {
  deals: Deal[];
  onStageChange: (dealId: string, newStage: string) => Promise<void>;
  onDealClick: (deal: Deal) => void;
  loading?: boolean;
}

export default function KanbanBoard({ deals, onStageChange, onDealClick, loading }: KanbanBoardProps) {
  const { t } = useTranslation();
  const [draggedDeal, setDraggedDeal] = useState<Deal | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

  const dealsByStage = STAGES.reduce((acc, stage) => {
    acc[stage] = deals.filter((deal) => deal.stage === stage);
    return acc;
  }, {} as Record<string, Deal[]>);

  const handleDragStart = (e: React.DragEvent, deal: Deal) => {
    setDraggedDeal(deal);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', deal.id);
    // Add visual feedback
    const target = e.target as HTMLElement;
    setTimeout(() => target.style.opacity = '0.5', 0);
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedDeal(null);
    setDragOverStage(null);
    const target = e.target as HTMLElement;
    target.style.opacity = '1';
  };

  const handleDragOver = (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverStage(stage);
  };

  const handleDragLeave = () => {
    setDragOverStage(null);
  };

  const handleDrop = async (e: React.DragEvent, newStage: string) => {
    e.preventDefault();
    setDragOverStage(null);

    if (!draggedDeal || draggedDeal.stage === newStage) return;

    try {
      await onStageChange(draggedDeal.id, newStage);
    } catch (error) {
      toast.error(t('errors.generic'));
    }
  };

  const getStageValue = (stage: string) => {
    return dealsByStage[stage].reduce((sum, deal) => sum + Number(deal.value || 0), 0);
  };

  if (loading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => (
          <div key={stage} className="flex-shrink-0 w-72 bg-gray-100 rounded-xl p-3 animate-pulse">
            <div className="h-10 bg-gray-200 rounded-lg mb-3" />
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-lg" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 min-h-[500px] sm:min-h-[600px] -mx-3 sm:mx-0 px-3 sm:px-0 snap-x snap-mandatory sm:snap-none">
      {STAGES.map((stage) => {
        const colors = STAGE_COLORS[stage];
        const stageDeals = dealsByStage[stage];
        const stageValue = getStageValue(stage);
        const isDragOver = dragOverStage === stage;

        return (
          <div
            key={stage}
            className={`flex-shrink-0 w-64 sm:w-72 rounded-xl transition-all duration-200 snap-start ${
              isDragOver ? 'ring-2 ring-indigo-500 ring-offset-2' : ''
            } ${colors.bg} ${colors.border} border`}
            onDragOver={(e) => handleDragOver(e, stage)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, stage)}
          >
            {/* Column Header */}
            <div className={`p-3 rounded-t-xl ${colors.header}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{stage}</span>
                  <span className="bg-white/50 text-xs px-2 py-0.5 rounded-full font-medium">
                    {stageDeals.length}
                  </span>
                </div>
              </div>
              <p className="text-xs mt-1 opacity-75">{formatCurrency(stageValue)}</p>
            </div>

            {/* Cards Container */}
            <div className="p-2 space-y-2 min-h-[200px]">
              {stageDeals.map((deal) => {
                const daysAgo = getDaysAgo(deal.lastContactDate);
                const needsFollowup = daysAgo > 7 && deal.status === 'Open';

                return (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, deal)}
                    onDragEnd={handleDragEnd}
                    onClick={() => onDealClick(deal)}
                    className={`bg-white rounded-lg p-3 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-all duration-200 hover:border-indigo-200 group ${
                      draggedDeal?.id === deal.id ? 'opacity-50' : ''
                    }`}
                  >
                    {/* Drag Handle */}
                    <div className="flex items-start gap-2">
                      <GripVertical className="w-4 h-4 text-gray-300 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab" />
                      <div className="flex-1 min-w-0">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-medium text-gray-900 text-sm truncate">{deal.name}</h4>
                          {needsFollowup && (
                            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                          )}
                        </div>

                        {/* Value & Priority */}
                        <div className="flex items-center gap-2 mt-2">
                          <span className="font-semibold text-indigo-600 text-sm">
                            {formatCurrency(deal.value)}
                          </span>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${getPriorityColor(deal.priority)} bg-opacity-20`}>
                            {deal.priority}
                          </span>
                        </div>

                        {/* Organization */}
                        {deal.organization && (
                          <div className="flex items-center gap-1 mt-2 text-xs text-gray-500">
                            <Building2 className="w-3 h-3" />
                            <span className="truncate">{deal.organization.companyName}</span>
                          </div>
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                          <div className="flex items-center gap-1 text-xs text-gray-400">
                            <Calendar className="w-3 h-3" />
                            <span>{t('time.daysAgo', { count: daysAgo })}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-10 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-indigo-500 rounded-full"
                                style={{ width: `${deal.probability}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-500">{deal.probability}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {stageDeals.length === 0 && (
                <div className={`border-2 border-dashed rounded-lg p-4 text-center text-sm text-gray-400 ${
                  isDragOver ? 'border-indigo-400 bg-indigo-50' : 'border-gray-200'
                }`}>
                  {isDragOver ? '⬇' : t('common.noData')}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
