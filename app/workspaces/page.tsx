'use client';

import { useState } from 'react';
import Link from 'next/link';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useWorkspace } from '@/contexts/workspace-context';
import { useTranslation } from '@/contexts/language-context';
import WorkspaceUsageWidget from '@/components/workspace/workspace-usage-widget';
import { Settings } from 'lucide-react';
import toast from 'react-hot-toast';

export default function WorkspacesPage() {
  const { t } = useTranslation();
  const { workspaces, currentWorkspace, setCurrentWorkspace, isLoading, createWorkspace, updateWorkspace, deleteWorkspace, addMember, removeMember } = useWorkspace();
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setSubmitting(true);
    const { workspace, error } = await createWorkspace(newName.trim(), newDescription.trim() || undefined);
    setSubmitting(false);
    if (!workspace) return toast.error(error || t('errors.genericError'));
    setNewName('');
    setNewDescription('');
    toast.success(t('workspaces.workspaceCreated'));
  };

  const startEdit = (workspace: any) => {
    setEditingId(workspace.id);
    setEditName(workspace.name || '');
    setEditDescription(workspace.description || '');
  };

  const handleUpdate = async () => {
    if (!editingId || !editName.trim()) return;
    setSubmitting(true);
    const updated = await updateWorkspace(editingId, editName.trim(), editDescription.trim() || undefined);
    setSubmitting(false);
    if (!updated) return toast.error(t('errors.genericError'));
    setEditingId(null);
    toast.success(t('workspaces.workspaceUpdated'));
  };

  const handleDelete = async (workspaceId: string) => {
    if (!confirm(`${t('workspaces.deleteWorkspace')}?`)) return;
    setSubmitting(true);
    const ok = await deleteWorkspace(workspaceId);
    setSubmitting(false);
    if (!ok) return toast.error(t('errors.genericError'));
    setEditingId(null);
    toast.success(t('workspaces.workspaceDeleted'));
  };

  const handleInvite = async () => {
    if (!currentWorkspace || !inviteEmail.trim()) return;
    setSubmitting(true);
    const ok = await addMember(currentWorkspace.id, inviteEmail.trim(), inviteRole);
    setSubmitting(false);
    if (!ok) return toast.error(t('errors.genericError'));
    setInviteEmail('');
    setInviteRole('member');
    toast.success(t('workspaces.memberInvited'));
  };

  const handleRemoveMember = async (userId: string) => {
    if (!currentWorkspace || !confirm(`${t('workspaces.removeMember')}?`)) return;
    setSubmitting(true);
    const ok = await removeMember(currentWorkspace.id, userId);
    setSubmitting(false);
    if (!ok) return toast.error(t('errors.genericError'));
    toast.success(t('workspaces.memberRemoved'));
  };

  if (isLoading) return <MainLayout title={t('workspaces.title')} subtitle={t('workspaces.subtitle')}><div className="py-16 text-center text-gray-500">{t('common.loading')}</div></MainLayout>;

  return (
    <MainLayout title={t('workspaces.title')} subtitle={t('workspaces.subtitle')}>
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Create New Workspace */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">{t('workspaces.newWorkspace')}</h2>
            <p className="mt-1 text-sm text-gray-500">Create a new workspace to organize your team and deals.</p>
          </div>
          <div className="px-6 py-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('workspaces.workspaceName')} <span className="text-red-500">*</span></label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Sales Team, EMEA Region..."
                className="max-w-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('workspaces.description')}</label>
              <Textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Optional description for this workspace..."
                rows={3}
                className="max-w-lg"
              />
            </div>
            <Button onClick={handleCreate} disabled={submitting || !newName.trim()} className="min-w-[120px]">
              {submitting ? t('common.loading') : t('common.create')}
            </Button>
          </div>
        </div>

        {/* Workspace List */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">{t('workspaces.title')}</h2>
            <p className="mt-1 text-sm text-gray-500">Manage and switch between your workspaces.</p>
          </div>
          <div className="divide-y divide-gray-100">
            {workspaces.length === 0 ? (
              <div className="px-6 py-12 text-center text-gray-400 text-sm">{t('common.noResults')}</div>
            ) : workspaces.map((workspace) => (
              <div key={workspace.id} className={`px-6 py-5 transition-colors ${currentWorkspace?.id === workspace.id ? 'bg-indigo-50/40 border-l-4 border-l-indigo-500' : 'border-l-4 border-l-transparent'}`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <button className="text-left font-semibold text-gray-900 hover:text-indigo-600 truncate" onClick={() => setCurrentWorkspace(workspace)}>
                        {workspace.name}
                      </button>
                      {currentWorkspace?.id === workspace.id && (
                        <span className="shrink-0 text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium">Active</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">
                      {workspace.memberCount} {t('workspaces.members')} &bull; {t(`workspaces.roles.${workspace.userRole}`)}
                    </p>
                    {workspace.description && <p className="text-sm text-gray-600 mt-1">{workspace.description}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {currentWorkspace?.id !== workspace.id && (
                      <Button size="sm" variant="outline" onClick={() => setCurrentWorkspace(workspace)}>{t('workspaces.switchWorkspace')}</Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => startEdit(workspace)}>{t('common.edit')}</Button>
                    <Link href={`/workspaces/${workspace.slug}/settings`}>
                      <Button size="sm" variant="outline" className="gap-1.5">
                        <Settings className="w-3.5 h-3.5" />
                        Settings
                      </Button>
                    </Link>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(workspace.id)} disabled={submitting || workspace.userRole !== 'owner'}>{t('common.delete')}</Button>
                  </div>
                </div>
                {editingId === workspace.id && (
                  <div className="mt-4 pt-4 border-t border-gray-100 grid gap-3 max-w-lg">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('workspaces.workspaceName')}</label>
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder={t('workspaces.workspaceName')} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('workspaces.description')}</label>
                      <Textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} placeholder={t('workspaces.description')} rows={3} />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleUpdate} disabled={submitting || !editName.trim()}>{t('common.update')}</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>{t('common.cancel')}</Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Team Members */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">{t('workspaces.members')}</h2>
            <p className="mt-1 text-sm text-gray-500">
              {currentWorkspace ? `Managing members for: ${currentWorkspace.name}` : 'Select a workspace to manage its members.'}
            </p>
          </div>
          {!currentWorkspace ? (
            <div className="px-6 py-10 text-center text-gray-400 text-sm">{t('workspaces.switchWorkspace')}</div>
          ) : (
            <div className="px-6 py-5 space-y-5">
              <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto] items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.email')}</label>
                  <Input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <Select value={inviteRole} onValueChange={setInviteRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">{t('workspaces.roles.admin')}</SelectItem>
                      <SelectItem value="member">{t('workspaces.roles.member')}</SelectItem>
                      <SelectItem value="viewer">{t('workspaces.roles.viewer')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleInvite} disabled={submitting || !inviteEmail.trim()}>{t('workspaces.inviteMember')}</Button>
              </div>
              <div className="rounded-xl border border-gray-200 overflow-hidden">
                {currentWorkspace.members.map((member, idx) => (
                  <div key={member.id} className={`flex items-center justify-between px-4 py-3 ${idx !== 0 ? 'border-t border-gray-100' : ''}`}>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{member.user.name}</p>
                      <p className="text-xs text-gray-500">{member.user.email} &bull; {t(`workspaces.roles.${member.role}`)}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => handleRemoveMember(member.user.id)}
                      disabled={submitting || member.role === 'owner'}
                    >
                      {t('workspaces.removeMember')}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Usage Widget */}
        {currentWorkspace && (
          <WorkspaceUsageWidget />
        )}

      </div>
    </MainLayout>
  );
}
