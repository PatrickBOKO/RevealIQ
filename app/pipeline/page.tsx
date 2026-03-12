'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/layout/main-layout';
import DealForm from '@/components/pipeline/deal-form';
import KanbanBoard from '@/components/pipeline/kanban-board';
import DealDetailModal from '@/components/pipeline/deal-detail-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Deal } from '@/types';
import { formatCurrency, formatDate, getStageColor, getPriorityColor, getDaysAgo } from '@/lib/utils';
import { useTranslation } from '@/contexts/language-context';
import {
  Plus,
  Search,
  ArrowUpDown,
  Pencil,
  Trash2,
  Phone,
  Building2,
  User,
  AlertTriangle,
  LayoutGrid,
  List,
  ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';

const STAGES = ['all', 'Lead', 'Qualified', 'Demo', 'Proposal', 'Closed Won', 'Closed Lost'];
const PRIORITIES = ['all', 'High', 'Medium', 'Low'];

type ViewMode = 'table' | 'kanban';

export default function PipelinePage() {
  const { t } = useTranslation();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    fetchDeals();
  }, [stageFilter, priorityFilter, sortBy, sortOrder]);

  const fetchDeals = async () => {
    try {
      const params = new URLSearchParams();
      if (stageFilter !== 'all') params.set('stage', stageFilter);
      if (priorityFilter !== 'all') params.set('priority', priorityFilter);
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
  };

  const handleEdit = (deal: Deal) => { setEditingDeal(deal); setFormOpen(true); };

  const handleDelete = async (dealId: string) => {
    if (!confirm(t('common.confirmDelete'))) return;
    try {
      const res = await fetch(`/api/deals/${dealId}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('pipeline.deleteDeal') + ' ✓'); fetchDeals(); }
      else toast.error(t('errors.generic'));
    } catch { toast.error(t('errors.generic')); }
  };

  const handleStageChange = async (dealId: string, newStage: string): Promise<void> => {
    const status = newStage === 'Closed Won' ? 'Won' : newStage === 'Closed Lost' ? 'Lost' : 'Open';
    const probability = newStage === 'Closed Won' ? 100 : newStage === 'Closed Lost' ? 0 : undefined;
    const res = await fetch(`/api/deals/${dealId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: newStage, status, ...(probability !== undefined && { probability }) }),
    });
    if (res.ok) { toast.success(t('notifications.dealUpdated')); fetchDeals(); }
    else throw new Error(t('errors.generic'));
  };

  const handleLogFollowup = async (dealId: string) => {
    try {
      const res = await fetch(`/api/deals/${dealId}/log-followup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: 'Follow-up logged' }),
      });
      if (res.ok) { toast.success(t('followups.logFollowup') + ' ✓'); fetchDeals(); }
    } catch { toast.error(t('errors.generic')); }
  };

  const toggleSort = (field: string) => {
    if (sortBy === field) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortOrder('desc'); }
  };

  const filteredDeals = deals.filter((deal) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      deal.name?.toLowerCase()?.includes(s) ||
      deal.organization?.companyName?.toLowerCase()?.includes(s) ||
      deal.contact?.name?.toLowerCase()?.includes(s)
    );
  });

  return (
    <MainLayout title={t('pipeline.title')} subtitle={t('pipeline.subtitle')}>
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col gap-3">
          {/* Top row: search + actions */}
          <div className="flex items-center gap-2">
            <form onSubmit={(e) => { e.preventDefault(); fetchDeals(); }} className="relative flex-1 max-w-xs sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('common.search') + '...'}
                className="pl-10 w-full"
              />
            </form>

            {/* Filter toggle (mobile) */}
            <button
              onClick={() => setFiltersOpen(!filtersOpen)}
              className="sm:hidden flex items-center gap-1 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
            >
              Filter <ChevronDown className={`w-4 h-4 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Desktop filters inline */}
            <div className="hidden sm:flex items-center gap-2">
              <Select value={stageFilter} onValueChange={setStageFilter}>
                <SelectTrigger className="w-32 lg:w-36">
                  <SelectValue placeholder={t('pipeline.stage')} />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s} value={s}>{s === 'all' ? t('common.all') : s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-32 lg:w-36">
                  <SelectValue placeholder={t('pipeline.priority')} />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>{p === 'all' ? t('common.all') : p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="ml-auto flex items-center gap-2">
              {/* View toggle */}
              <div className="hidden sm:flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('table')}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'table' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <List className="w-4 h-4" />
                  <span className="hidden lg:inline">{t('pipeline.tableView')}</span>
                </button>
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'kanban' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span className="hidden lg:inline">{t('pipeline.kanbanView')}</span>
                </button>
              </div>
              <Button onClick={() => { setEditingDeal(null); setFormOpen(true); }} size="sm" className="sm:size-auto">
                <Plus className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">{t('pipeline.newDeal')}</span>
              </Button>
            </div>
          </div>

          {/* Mobile filters dropdown */}
          {filtersOpen && (
            <div className="sm:hidden flex flex-col gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <Select value={stageFilter} onValueChange={setStageFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t('pipeline.stage')} />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s} value={s}>{s === 'all' ? t('common.all') : s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t('pipeline.priority')} />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>{p === 'all' ? t('common.all') : p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {/* Mobile view toggle */}
              <div className="flex items-center bg-white rounded-lg p-1 border border-gray-200">
                <button
                  onClick={() => setViewMode('table')}
                  className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'table' ? 'bg-indigo-600 text-white' : 'text-gray-500'}`}
                >
                  <List className="w-4 h-4" /> {t('pipeline.tableView')}
                </button>
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'kanban' ? 'bg-indigo-600 text-white' : 'text-gray-500'}`}
                >
                  <LayoutGrid className="w-4 h-4" /> {t('pipeline.kanbanView')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Kanban View */}
        {viewMode === 'kanban' && (
          <KanbanBoard
            deals={filteredDeals}
            onStageChange={handleStageChange}
            onDealClick={setSelectedDeal}
            loading={loading}
          />
        )}

        {/* Table View */}
        {viewMode === 'table' && (
          <>
            {/* Desktop table */}
            <div className="hidden md:block bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.priority')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <button onClick={() => toggleSort('name')} className="flex items-center gap-1 hover:text-gray-700">
                          {t('pipeline.dealName')} <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.organization')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.stage')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <button onClick={() => toggleSort('value')} className="flex items-center gap-1 hover:text-gray-700">
                          {t('pipeline.value')} <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.probability')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.expectedClose')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('pipeline.lastContact')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-500">{t('common.loading')}</td></tr>
                    ) : filteredDeals.length === 0 ? (
                      <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-500">{t('common.noResults')}</td></tr>
                    ) : filteredDeals.map((deal) => {
                      const daysAgo = getDaysAgo(deal.lastContactDate);
                      const needsFollowup = daysAgo > 7 && deal.status === 'Open';
                      return (
                        <tr key={deal.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setSelectedDeal(deal)}>
                          <td className="px-4 py-3">
                            <span className={`font-medium text-sm ${getPriorityColor(deal.priority)}`}>{deal.priority}</span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-900">{deal.name}</p>
                            {deal.contact && (
                              <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                <User className="w-3 h-3" />{deal.contact.name}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {deal.organization && (
                              <span className="text-sm text-gray-700 flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-gray-400" />{deal.organization.companyName}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <Select value={deal.stage} onValueChange={(v) => handleStageChange(deal.id, v)}>
                              <SelectTrigger className={`w-32 h-8 text-xs ${getStageColor(deal.stage)}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {STAGES.filter((s) => s !== 'all').map((s) => (
                                  <SelectItem key={s} value={s}>{s}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-900">{formatCurrency(deal.value)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${deal.probability}%` }} />
                              </div>
                              <span className="text-sm text-gray-600">{deal.probability}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{formatDate(deal.expectedClose)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <span className={`text-sm ${needsFollowup ? 'text-red-600 font-medium' : 'text-gray-600'}`}>{t('time.daysAgo', { count: daysAgo })}</span>
                              {needsFollowup && <AlertTriangle className="w-4 h-4 text-red-500" />}
                            </div>
                          </td>
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center gap-1">
                              <Button size="icon" variant="ghost" onClick={() => handleLogFollowup(deal.id)} title={t('followups.logFollowup')}>
                                <Phone className="w-4 h-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => handleEdit(deal)} title={t('common.edit')}>
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => handleDelete(deal.id)} title={t('common.delete')}>
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile card list */}
            <div className="md:hidden space-y-3">
              {loading ? (
                <div className="bg-white rounded-xl p-8 text-center text-gray-500">{t('common.loading')}</div>
              ) : filteredDeals.length === 0 ? (
                <div className="bg-white rounded-xl p-8 text-center text-gray-500">{t('common.noResults')}</div>
              ) : filteredDeals.map((deal) => {
                const daysAgo = getDaysAgo(deal.lastContactDate);
                const needsFollowup = daysAgo > 7 && deal.status === 'Open';
                return (
                  <div
                    key={deal.id}
                    className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 cursor-pointer active:bg-gray-50"
                    onClick={() => setSelectedDeal(deal)}
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900 truncate">{deal.name}</h3>
                        {deal.organization && (
                          <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3" />{deal.organization.companyName}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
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
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStageColor(deal.stage)}`}>{deal.stage}</span>
                      <span className={`text-xs font-medium ${getPriorityColor(deal.priority)}`}>{deal.priority}</span>
                      <span className="font-semibold text-gray-900">{formatCurrency(deal.value)}</span>
                      <span className="text-gray-500">{deal.probability}%</span>
                      {needsFollowup && (
                        <span className="flex items-center gap-1 text-red-600 text-xs font-medium">
                          <AlertTriangle className="w-3 h-3" />{t('followups.overdue')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {selectedDeal && (
        <DealDetailModal
          deal={selectedDeal}
          onClose={() => setSelectedDeal(null)}
          onUpdate={() => {
            fetchDeals();
            fetch(`/api/deals/${selectedDeal.id}`).then(r => r.json()).then(d => setSelectedDeal(d)).catch(() => {});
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
