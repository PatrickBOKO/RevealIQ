'use client';

import { useEffect, useState, useCallback } from 'react';
import MainLayout from '@/components/layout/main-layout';
import DealForm from '@/components/pipeline/deal-form';
import KanbanBoard from '@/components/pipeline/kanban-board';
import DealDetailModal from '@/components/pipeline/deal-detail-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Deal } from '@/types';
import { formatCurrency, formatDate, getStageColor, getPriorityColor, getDaysAgo } from '@/lib/utils';
import { useTranslation } from '@/contexts/language-context';
import { useWorkspace } from '@/contexts/workspace-context';
import {
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  MoreHorizontal,
  Pencil,
  Trash2,
  Phone,
  Building2,
  User,
  Calendar,
  AlertTriangle,
  LayoutGrid,
  List,
  ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';

const STAGES = ['all', 'Lead', 'Qualified', 'Demo', 'Proposal', 'Closed Won', 'Closed Lost'];
const PRIORITIES = ['all', 'High', 'Medium', 'Low'];
const STATUSES = ['all', 'Open', 'Won', 'Lost'];

type ViewMode = 'table' | 'kanban';

export default function PipelinePage() {
  const { t } = useTranslation();
  const { currentWorkspace, isViewer } = useWorkspace();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentWorkspace?.id) params.set('workspaceId', currentWorkspace.id);
      if (stageFilter !== 'all') params.set('stage', stageFilter);
      if (priorityFilter !== 'all') params.set('priority', priorityFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search) params.set('search', search);
      params.set('sortBy', sortBy);
      params.set('sortOrder', sortOrder);

      const res = await fetch(`/api/deals?${params.toString()}`);
      if (res.ok) setDeals(await res.json());
    } catch (error) {
      console.error('Error fetching deals:', error);
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace?.id, stageFilter, priorityFilter, statusFilter, search, sortBy, sortOrder]);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDeals();
  };

  const handleEdit = (deal: Deal) => {
    setEditingDeal(deal);
    setFormOpen(true);
  };

  const handleDelete = async (dealId: string) => {
    if (!confirm(t('common.confirm') + '?')) return;

    try {
      const res = await fetch(`/api/deals/${dealId}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(t('pipeline.dealDeleted'));
        fetchDeals();
      } else {
        toast.error(t('errors.failedToDeleteDeal'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    }
  };

  const handleStageChange = async (dealId: string, newStage: string): Promise<void> => {
    const status = newStage === 'Closed Won' ? 'Won' : newStage === 'Closed Lost' ? 'Lost' : 'Open';
    const probability = newStage === 'Closed Won' ? 100 : newStage === 'Closed Lost' ? 0 : undefined;

    const res = await fetch(`/api/deals/${dealId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: newStage, status, ...(probability !== undefined && { probability }) }),
    });

    if (res.ok) {
      toast.success(t('pipeline.dealUpdated'));
      fetchDeals();
    } else {
      throw new Error('Failed to update stage');
    }
  };

  const handleDealClick = (deal: Deal) => {
    setSelectedDeal(deal);
  };

  const handleLogFollowup = async (dealId: string) => {
    try {
      const res = await fetch(`/api/deals/${dealId}/log-followup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: 'Follow-up logged' }),
      });

      if (res.ok) {
        toast.success(t('pipeline.followupLogged'));
        fetchDeals();
      }
    } catch (error) {
      toast.error(t('errors.failedToLogFollowup'));
    }
  };

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const filteredDeals = deals.filter((deal) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      deal.name?.toLowerCase()?.includes(searchLower) ||
      deal.organization?.companyName?.toLowerCase()?.includes(searchLower) ||
      deal.contact?.name?.toLowerCase()?.includes(searchLower)
    );
  });

  return (
    <MainLayout title={t('pipeline.title')} subtitle={t('pipeline.subtitle')}>
      <div className="space-y-4 md:space-y-6">
        {/* Header - Mobile Optimized */}
        <div className="flex flex-col gap-4">
          {/* Top row: Search and Add button */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('common.search') + '...'}
                className="pl-10 h-11 w-full"
              />
            </form>

            <div className="flex items-center gap-2">
              {/* Mobile filter toggle */}
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="sm:hidden h-11 px-4"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
                <ChevronDown className={`w-4 h-4 ml-1 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </Button>

              {/* View Toggle */}
              <div className="hidden sm:flex items-center bg-gray-100 rounded-xl p-1">
                <button
                  onClick={() => setViewMode('table')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    viewMode === 'table'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <List className="w-4 h-4" />
                  <span className="hidden md:inline">{t('pipeline.tableView')}</span>
                </button>
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    viewMode === 'kanban'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span className="hidden md:inline">{t('pipeline.kanbanView')}</span>
                </button>
              </div>

              <Button 
                onClick={() => { setEditingDeal(null); setFormOpen(true); }}
                className="h-11 shadow-lg shadow-indigo-500/20"
              >
                <Plus className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">{t('pipeline.newDeal')}</span>
              </Button>
            </div>
          </div>

          {/* Filters row - collapsible on mobile */}
          <div className={`flex flex-wrap gap-2 ${showFilters ? 'block' : 'hidden sm:flex'}`}>
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-full sm:w-36 h-10">
                <SelectValue placeholder={t('pipeline.stage')} />
              </SelectTrigger>
              <SelectContent>
                {STAGES.map((stage) => (
                  <SelectItem key={stage} value={stage}>
                    {stage === 'all' ? t('common.all') + ' Stages' : stage}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full sm:w-36 h-10">
                <SelectValue placeholder={t('pipeline.priority')} />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((priority) => (
                  <SelectItem key={priority} value={priority}>
                    {priority === 'all' ? t('common.all') + ' Priorities' : priority}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Mobile view toggle */}
            <div className="flex sm:hidden items-center bg-gray-100 rounded-xl p-1 w-full">
              <button
                onClick={() => setViewMode('table')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  viewMode === 'table'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500'
                }`}
              >
                <List className="w-4 h-4" />
                Table
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  viewMode === 'kanban'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                Kanban
              </button>
            </div>
          </div>
        </div>

        {/* Kanban View */}
        {viewMode === 'kanban' && (
          <KanbanBoard
            deals={filteredDeals}
            onStageChange={handleStageChange}
            onDealClick={handleDealClick}
            loading={loading}
          />
        )}

        {/* Table View */}
        {viewMode === 'table' && (
          <>
            {/* Mobile Card View */}
            <div className="block lg:hidden space-y-3">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent" />
                </div>
              ) : filteredDeals.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-gray-500">
                  {t('common.noResults')}
                </div>
              ) : (
                filteredDeals.map((deal) => {
                  const daysAgo = getDaysAgo(deal.lastContactDate);
                  const needsFollowup = daysAgo > 7 && deal.status === 'Open';

                  return (
                    <div
                      key={deal.id}
                      onClick={() => handleDealClick(deal)}
                      className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-all cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${getPriorityColor(deal.priority)}`}>
                              {deal.priority}
                            </span>
                            {needsFollowup && (
                              <span className="flex items-center gap-1 text-xs text-red-600">
                                <AlertTriangle className="w-3 h-3" />
                                {daysAgo}d
                              </span>
                            )}
                          </div>
                          <h3 className="font-semibold text-gray-900 truncate">{deal.name}</h3>
                          {deal.organization && (
                            <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                              <Building2 className="w-3 h-3" />
                              {deal.organization.companyName}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-900">{formatCurrency(deal.value)}</p>
                          <p className="text-xs text-gray-500">{deal.probability}% prob</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${getStageColor(deal.stage)}`}>
                          {deal.stage}
                        </span>
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleLogFollowup(deal.id)}>
                            <Phone className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleEdit(deal)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(deal.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100">
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.priority')}</th>
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <button onClick={() => toggleSort('name')} className="flex items-center gap-1 hover:text-gray-700">
                          {t('pipeline.dealName')} <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.organization')}</th>
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.stage')}</th>
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <button onClick={() => toggleSort('value')} className="flex items-center gap-1 hover:text-gray-700">
                          {t('pipeline.value')} <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.probability')}</th>
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.expectedClose')}</th>
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.lastContact')}</th>
                      <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                          {t('common.loading')}
                        </td>
                      </tr>
                    ) : filteredDeals.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                          {t('common.noResults')}
                        </td>
                      </tr>
                    ) : (
                      filteredDeals.map((deal) => {
                        const daysAgo = getDaysAgo(deal.lastContactDate);
                        const needsFollowup = daysAgo > 7 && deal.status === 'Open';

                        return (
                          <tr key={deal.id} className="hover:bg-gray-50/50 transition-colors cursor-pointer" onClick={() => handleDealClick(deal)}>
                            <td className="px-4 py-3.5">
                              <span className={`font-medium text-sm ${getPriorityColor(deal.priority)}`}>
                                {deal.priority}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <div>
                                <p className="font-semibold text-gray-900">{deal.name}</p>
                                {deal.contact && (
                                  <p className="text-sm text-gray-500 flex items-center gap-1">
                                    <User className="w-3 h-3" />
                                    {deal.contact.name}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              {deal.organization && (
                                <span className="text-sm text-gray-700 flex items-center gap-1">
                                  <Building2 className="w-3 h-3 text-gray-400" />
                                  {deal.organization.companyName}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                              <Select value={deal.stage} onValueChange={(v) => handleStageChange(deal.id, v)}>
                                <SelectTrigger className={`w-32 h-8 text-xs ${getStageColor(deal.stage)}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {STAGES.filter((s) => s !== 'all').map((stage) => (
                                    <SelectItem key={stage} value={stage}>
                                      {stage}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-gray-900">
                              {formatCurrency(deal.value)}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full"
                                    style={{ width: `${deal.probability}%` }}
                                  />
                                </div>
                                <span className="text-sm text-gray-600">{deal.probability}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-sm text-gray-600">
                              {formatDate(deal.expectedClose)}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <span className={`text-sm ${needsFollowup ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                                  {daysAgo}d ago
                                </span>
                                {needsFollowup && <AlertTriangle className="w-4 h-4 text-red-500" />}
                              </div>
                            </td>
                            <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center gap-1">
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleLogFollowup(deal.id)} title="Log Follow-up">
                                  <Phone className="w-4 h-4" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleEdit(deal)} title="Edit">
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(deal.id)} title="Delete">
                                  <Trash2 className="w-4 h-4 text-red-500" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Deal Detail Modal */}
      {selectedDeal && (
        <DealDetailModal
          deal={selectedDeal}
          onClose={() => setSelectedDeal(null)}
          onUpdate={() => {
            fetchDeals();
            // Refresh selected deal
            fetch(`/api/deals/${selectedDeal.id}`)
              .then(res => res.json())
              .then(data => setSelectedDeal(data))
              .catch(() => {});
          }}
          onDelete={handleDelete}
        />
      )}

      <DealForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditingDeal(null); }}
        deal={editingDeal}
        onSave={fetchDeals}
      />
    </MainLayout>
  );
}
