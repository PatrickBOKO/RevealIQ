'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { FollowUp, Deal } from '@/types';
import { formatCurrency, getStageColor, formatDate } from '@/lib/utils';
import { useTranslation } from '@/contexts/language-context';
import {
  Clock,
  Phone,
  Building2,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Plus,
  Edit2,
  Trash2,
  Bell,
  Target,
  User,
  Check,
  X,
  CalendarClock,
  MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';

const PRIORITIES = ['High', 'Medium', 'Low'];

export default function FollowupsPage() {
  const { t } = useTranslation();
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'all' | 'today' | 'week' | 'overdue' | 'completed'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingFollowup, setEditingFollowup] = useState<FollowUp | null>(null);
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [selectedFollowup, setSelectedFollowup] = useState<FollowUp | null>(null);
  const [completeNote, setCompleteNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    dealId: '',
    title: '',
    description: '',
    dueDate: '',
    dueTime: '',
    priority: 'Medium',
  });

  useEffect(() => {
    fetchFollowups();
    fetchDeals();
  }, [view]);

  const fetchFollowups = async () => {
    try {
      const res = await fetch(`/api/followups?view=${view}`);
      if (res.ok) setFollowups(await res.json());
    } catch (error) {
      console.error('Error fetching follow-ups:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeals = async () => {
    try {
      const res = await fetch('/api/deals?status=Open');
      if (res.ok) setDeals(await res.json());
    } catch (error) {
      console.error('Error fetching deals:', error);
    }
  };

  const handleOpenForm = (followup?: FollowUp) => {
    if (followup) {
      setEditingFollowup(followup);
      setForm({
        dealId: followup.dealId,
        title: followup.title,
        description: followup.description || '',
        dueDate: new Date(followup.dueDate).toISOString().split('T')[0],
        dueTime: followup.dueTime || '',
        priority: followup.priority,
      });
    } else {
      setEditingFollowup(null);
      setForm({
        dealId: '',
        title: '',
        description: '',
        dueDate: new Date().toISOString().split('T')[0],
        dueTime: '',
        priority: 'Medium',
      });
    }
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.dealId || !form.title || !form.dueDate) {
      toast.error(t('errors.fillRequiredFields'));
      return;
    }

    setSubmitting(true);
    try {
      const url = editingFollowup
        ? `/api/followups/${editingFollowup.id}`
        : '/api/followups';
      const method = editingFollowup ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        toast.success(editingFollowup ? t('followups.editFollowup') : t('followups.createFollowup'));
        setFormOpen(false);
        fetchFollowups();
      } else {
        toast.error(t('errors.failedToSaveFollowup'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async () => {
    if (!selectedFollowup) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/followups/${selectedFollowup.id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: completeNote }),
      });

      if (res.ok) {
        toast.success(t('followups.completeFollowup'));
        setCompleteDialogOpen(false);
        setSelectedFollowup(null);
        setCompleteNote('');
        fetchFollowups();
      } else {
        toast.error(t('errors.failedToCompleteFollowup'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('followups.deleteConfirm'))) return;

    try {
      const res = await fetch(`/api/followups/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(t('success.deleted'));
        fetchFollowups();
      } else {
        toast.error(t('errors.failedToDeleteFollowup'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    }
  };

  const openCompleteDialog = (followup: FollowUp) => {
    setSelectedFollowup(followup);
    setCompleteNote('');
    setCompleteDialogOpen(true);
  };

  const getUrgencyColor = (followup: FollowUp) => {
    if (followup.status === 'completed') return 'bg-green-100 text-green-800 border-green-200';
    if (followup.isOverdue) return 'bg-red-100 text-red-800 border-red-200';
    if (followup.daysUntilDue !== undefined && followup.daysUntilDue <= 1) return 'bg-orange-100 text-orange-800 border-orange-200';
    return 'bg-blue-100 text-blue-800 border-blue-200';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'bg-red-100 text-red-700';
      case 'Medium': return 'bg-yellow-100 text-yellow-700';
      case 'Low': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const tabs = [
    { key: 'all', label: t('common.all'), icon: Clock, count: followups.filter(f => f.status === 'pending').length },
    { key: 'today', label: t('followups.urgent'), icon: AlertTriangle },
    { key: 'week', label: t('followups.thisWeek'), icon: Calendar },
    { key: 'overdue', label: t('followups.overdue'), icon: AlertTriangle },
    { key: 'completed', label: t('common.completed') || 'Completed', icon: CheckCircle },
  ];

  // Stats
  const stats = {
    total: followups.filter(f => f.status === 'pending').length,
    overdue: followups.filter(f => f.isOverdue).length,
    dueToday: followups.filter(f => f.daysUntilDue === 0 && f.status === 'pending').length,
    completed: followups.filter(f => f.status === 'completed').length,
  };

  return (
    <MainLayout title={t('followups.title')} subtitle={t('followups.subtitle')}>
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <CalendarClock className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                <p className="text-sm text-gray-500">Pending</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.overdue}</p>
                <p className="text-sm text-gray-500">Overdue</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <Bell className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.dueToday}</p>
                <p className="text-sm text-gray-500">Due Today</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.completed}</p>
                <p className="text-sm text-gray-500">Completed</p>
              </div>
            </div>
          </div>
        </div>

        {/* Header with Tabs and Add Button */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <Button
                key={tab.key}
                variant={view === tab.key ? 'default' : 'outline'}
                onClick={() => setView(tab.key as any)}
                className="flex items-center gap-2"
                size="sm"
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.count !== undefined && (
                  <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-white/20">
                    {tab.count}
                  </span>
                )}
              </Button>
            ))}
          </div>
          <Button onClick={() => handleOpenForm()} className="shadow-lg shadow-indigo-500/20">
            <Plus className="w-4 h-4 mr-2" />
            {t('followups.schedule')}
          </Button>
        </div>

        {/* Follow-up list */}
        <div className="bg-white rounded-xl shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-gray-500">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto mb-4" />
              {t('common.loading')}
            </div>
          ) : followups.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {view === 'completed' ? 'No completed follow-ups' : 'All caught up!'}
              </h3>
              <p className="text-gray-500 mb-6">
                {view === 'completed' 
                  ? 'Complete some follow-ups to see them here.' 
                  : 'No follow-ups needed right now. Schedule a new one to stay on track.'}
              </p>
              {view !== 'completed' && (
                <Button onClick={() => handleOpenForm()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Schedule Follow-up
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {followups.map((followup) => (
                <div
                  key={followup.id}
                  className={`p-4 sm:p-5 hover:bg-gray-50 transition-colors ${
                    followup.status === 'completed' ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {/* Due Date Badge */}
                      <div className={`flex-shrink-0 px-3 py-2 rounded-lg border text-center min-w-[80px] ${getUrgencyColor(followup)}`}>
                        {followup.status === 'completed' ? (
                          <div className="flex items-center justify-center gap-1">
                            <Check className="w-4 h-4" />
                            <span className="text-xs font-medium">Done</span>
                          </div>
                        ) : (
                          <>
                            <span className="text-lg font-bold block">
                              {new Date(followup.dueDate).getDate()}
                            </span>
                            <span className="text-xs">
                              {new Date(followup.dueDate).toLocaleDateString('en-US', { month: 'short' })}
                            </span>
                          </>
                        )}
                      </div>
                      
                      {/* Follow-up Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h4 className={`font-semibold text-gray-900 ${followup.status === 'completed' ? 'line-through' : ''}`}>
                            {followup.title}
                          </h4>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${getPriorityColor(followup.priority)}`}>
                            {followup.priority}
                          </span>
                          {followup.isOverdue && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              Overdue
                            </span>
                          )}
                        </div>
                        
                        {followup.description && (
                          <p className="text-sm text-gray-600 mb-2 line-clamp-2">{followup.description}</p>
                        )}

                        <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap">
                          {followup.deal && (
                            <span className="flex items-center gap-1">
                              <Target className="w-3 h-3" />
                              {followup.deal.name}
                            </span>
                          )}
                          {followup.deal?.organization && (
                            <span className="flex items-center gap-1">
                              <Building2 className="w-3 h-3" />
                              {followup.deal.organization.companyName}
                            </span>
                          )}
                          {followup.dueTime && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {followup.dueTime}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 sm:flex-shrink-0">
                      {followup.status === 'pending' && (
                        <>
                          {followup.deal && (
                            <div className="hidden sm:block text-right mr-4">
                              <p className="font-semibold text-gray-900">{formatCurrency(followup.deal.value)}</p>
                              <p className={`text-xs ${getStageColor(followup.deal.stage)}`}>{followup.deal.stage}</p>
                            </div>
                          )}
                          <Button 
                            size="sm" 
                            onClick={() => openCompleteDialog(followup)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Check className="w-4 h-4 sm:mr-1" />
                            <span className="hidden sm:inline">Complete</span>
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleOpenForm(followup)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(followup.id)} className="text-red-500 hover:text-red-600 hover:bg-red-50">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Follow-up Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-indigo-600" />
              {editingFollowup ? 'Edit Follow-up' : 'Schedule Follow-up'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Deal *</label>
              <Select value={form.dealId} onValueChange={(v) => setForm({ ...form, dealId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a deal" />
                </SelectTrigger>
                <SelectContent>
                  {deals.map((deal) => (
                    <SelectItem key={deal.id} value={deal.id}>
                      <div className="flex items-center gap-2">
                        <span>{deal.name}</span>
                        {deal.organization && (
                          <span className="text-xs text-gray-500">({deal.organization.companyName})</span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Title *</label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Follow-up call, Send proposal..."
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Description</label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Add notes or details..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Due Date *</label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Time</label>
                <Input
                  type="time"
                  value={form.dueTime}
                  onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Priority</label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${
                          priority === 'High' ? 'bg-red-500' :
                          priority === 'Medium' ? 'bg-yellow-500' : 'bg-green-500'
                        }`} />
                        {priority}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? t('common.loading') : editingFollowup ? 'Update' : 'Schedule'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Complete Follow-up Dialog */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Complete Follow-up
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedFollowup && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900">{selectedFollowup.title}</h4>
                {selectedFollowup.deal && (
                  <p className="text-sm text-gray-500 mt-1">
                    Deal: {selectedFollowup.deal.name}
                  </p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Notes (optional)</label>
              <Textarea
                value={completeNote}
                onChange={(e) => setCompleteNote(e.target.value)}
                placeholder="Add any notes about this follow-up..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompleteDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleComplete} disabled={submitting} className="bg-green-600 hover:bg-green-700">
              {submitting ? t('common.loading') : 'Mark Complete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
