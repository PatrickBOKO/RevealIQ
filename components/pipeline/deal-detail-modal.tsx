'use client';

import { useState, useEffect } from 'react';
import { Deal, Activity } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency, formatDate, getStageColor, getPriorityColor, getDaysAgo } from '@/lib/utils';
import { useTranslation } from '@/contexts/language-context';
import {
  X,
  Building2,
  User,
  Calendar,
  Phone,
  Mail,
  DollarSign,
  Target,
  Clock,
  MessageSquare,
  ArrowRight,
  Edit2,
  Save,
  Trash2,
  AlertTriangle,
  Activity as ActivityIcon,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

const STAGES = ['Lead', 'Qualified', 'Demo', 'Proposal', 'Closed Won', 'Closed Lost'];
const PRIORITIES = ['High', 'Medium', 'Low'];

interface DealDetailModalProps {
  deal: Deal | null;
  onClose: () => void;
  onUpdate: () => void;
  onDelete: (dealId: string) => void;
}

export default function DealDetailModal({ deal, onClose, onUpdate, onDelete }: DealDetailModalProps) {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<Deal>>({});
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [followupNote, setFollowupNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (deal) {
      setEditData({
        name: deal.name,
        stage: deal.stage,
        priority: deal.priority,
        value: deal.value,
        probability: deal.probability,
        notes: deal.notes,
      });
      fetchActivities();
    }
  }, [deal]);

  const fetchActivities = async () => {
    if (!deal) return;
    setLoadingActivities(true);
    try {
      const res = await fetch(`/api/deals/${deal.id}`);
      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities || []);
      }
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setLoadingActivities(false);
    }
  };

  const handleSave = async () => {
    if (!deal) return;
    setSubmitting(true);
    try {
      const status = editData.stage === 'Closed Won' ? 'Won' : editData.stage === 'Closed Lost' ? 'Lost' : 'Open';
      const res = await fetch(`/api/deals/${deal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editData, status }),
      });

      if (res.ok) {
        toast.success(t('notifications.dealUpdated'));
        setIsEditing(false);
        onUpdate();
        fetchActivities();
      } else {
        toast.error(t('errors.generic'));
      }
    } catch (error) {
      toast.error(t('errors.generic'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogFollowup = async () => {
    if (!deal) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/deals/${deal.id}/log-followup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: followupNote || t('followups.logFollowup') }),
      });

      if (res.ok) {
        toast.success(t('followups.logFollowup') + ' ✓');
        setFollowupNote('');
        fetchActivities();
        onUpdate();
      } else {
        toast.error(t('errors.generic'));
      }
    } catch (error) {
      toast.error(t('errors.generic'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deal) return;
    if (!confirm(t('common.confirmDelete'))) return;
    onDelete(deal.id);
    onClose();
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'follow_up':
        return <Phone className="w-4 h-4 text-green-600" />;
      case 'stage_change':
        return <ArrowRight className="w-4 h-4 text-blue-600" />;
      case 'note':
        return <MessageSquare className="w-4 h-4 text-purple-600" />;
      case 'deal_won':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'deal_lost':
        return <XCircle className="w-4 h-4 text-red-600" />;
      default:
        return <ActivityIcon className="w-4 h-4 text-gray-600" />;
    }
  };

  if (!deal) return null;

  const daysAgo = getDaysAgo(deal.lastContactDate);
  const needsFollowup = daysAgo > 7 && deal.status === 'Open';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92dvh] sm:max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStageColor(deal.stage)}`}>
              {deal.stage}
            </div>
            {needsFollowup && (
              <div className="flex items-center gap-1 text-amber-600 text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>{t('followups.overdue')}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setIsEditing(false)} disabled={submitting}>
                  {t('common.cancel')}
                </Button>
                <Button size="sm" onClick={handleSave} disabled={submitting}>
                  <Save className="w-4 h-4 mr-1" />
                  {t('common.save')}
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="icon" onClick={() => setIsEditing(true)}>
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={handleDelete} className="text-red-500 hover:text-red-600">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </>
            )}
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Left Column - Deal Info */}
            <div className="space-y-6">
              {/* Deal Name & Value */}
              <div>
                {isEditing ? (
                  <Input
                    value={editData.name || ''}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="text-xl font-bold mb-2"
                  />
                ) : (
                  <h2 className="text-xl font-bold text-gray-900 mb-2">{deal.name}</h2>
                )}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-green-600" />
                    {isEditing ? (
                      <Input
                        type="number"
                        value={editData.value || ''}
                        onChange={(e) => setEditData({ ...editData, value: e.target.value })}
                        className="w-32"
                      />
                    ) : (
                      <span className="text-2xl font-bold text-green-600">{formatCurrency(deal.value)}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                    <Target className="w-4 h-4" />
                    <span>{t('pipeline.probability')}</span>
                  </div>
                  {isEditing ? (
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={editData.probability || ''}
                      onChange={(e) => setEditData({ ...editData, probability: Number(e.target.value) })}
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${deal.probability}%` }}
                        />
                      </div>
                      <span className="font-semibold text-gray-900">{deal.probability}%</span>
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                    <Clock className="w-4 h-4" />
                    <span>{t('pipeline.stage')}</span>
                  </div>
                  {isEditing ? (
                    <Select
                      value={editData.stage || ''}
                      onValueChange={(v) => setEditData({ ...editData, stage: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STAGES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="font-semibold text-gray-900">{deal.stage}</span>
                  )}
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{t('pipeline.priority')}</span>
                  </div>
                  {isEditing ? (
                    <Select
                      value={editData.priority || ''}
                      onValueChange={(v) => setEditData({ ...editData, priority: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PRIORITIES.map((p) => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className={`font-semibold ${getPriorityColor(deal.priority)}`}>{deal.priority}</span>
                  )}
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                    <Calendar className="w-4 h-4" />
                    <span>{t('pipeline.expectedClose')}</span>
                  </div>
                  <span className="font-semibold text-gray-900">{formatDate(deal.expectedClose) || t('common.noData')}</span>
                </div>
              </div>

              {/* Organization & Contact */}
              {(deal.organization || deal.contact) && (
                <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                  {deal.organization && (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{deal.organization.companyName}</p>
                        <p className="text-sm text-gray-500">{deal.organization.industry}</p>
                      </div>
                    </div>
                  )}
                  {deal.contact && (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <User className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{deal.contact.name}</p>
                        {deal.contact.email && (
                          <p className="text-sm text-gray-500 flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {deal.contact.email}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('pipeline.notes')}</label>
                {isEditing ? (
                  <Textarea
                    value={editData.notes || ''}
                    onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
                    rows={4}
                    placeholder={t('pipeline.addNotes')}
                  />
                ) : (
                  <p className="text-gray-600 bg-gray-50 rounded-lg p-4 min-h-[100px]">
                    {deal.notes || t('common.noData')}
                  </p>
                )}
              </div>
            </div>

            {/* Right Column - Activity Timeline */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <ActivityIcon className="w-5 h-5 text-indigo-600" />
                {t('dashboard.recentActivity')}
              </h3>

              {/* Log Follow-up */}
              <div className="bg-indigo-50 rounded-lg p-4">
                <div className="flex gap-2">
                  <Input
                    value={followupNote}
                    onChange={(e) => setFollowupNote(e.target.value)}
                    placeholder={t('followups.followupNotes')}
                    className="flex-1 bg-white"
                  />
                  <Button onClick={handleLogFollowup} disabled={submitting}>
                    <Phone className="w-4 h-4 mr-1" />
                    {t('followups.logFollowup')}
                  </Button>
                </div>
              </div>

              {/* Timeline */}
              <div className="space-y-4 max-h-[400px] overflow-y-auto">
                {loadingActivities ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex gap-3 animate-pulse">
                        <div className="w-8 h-8 bg-gray-200 rounded-full" />
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                          <div className="h-3 bg-gray-200 rounded w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : activities.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    <ActivityIcon className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                    <p>{t('common.noData')}</p>
                  </div>
                ) : (
                  activities.map((activity, index) => (
                    <div key={activity.id} className="flex gap-3">
                      <div className="relative">
                        <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                          {getActivityIcon(activity.type)}
                        </div>
                        {index < activities.length - 1 && (
                          <div className="absolute top-8 left-1/2 -translate-x-1/2 w-0.5 h-full bg-gray-200" />
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="bg-white rounded-lg p-3 border border-gray-100 shadow-sm">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-900 capitalize">
                              {activity.type.replace('_', ' ')}
                            </span>
                            <span className="text-xs text-gray-500">
                              {formatDate(activity.date)}
                            </span>
                          </div>
                          {activity.notes && (
                            <p className="text-sm text-gray-600">{activity.notes}</p>
                          )}
                          {activity.user && (
                            <p className="text-xs text-gray-400 mt-1">{t('common.by')} {activity.user.name}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
