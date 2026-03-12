'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/contexts/language-context';
import {
  Building2, Plus, Users, Settings, Trash2, UserPlus, Crown,
  Shield, User, ChevronRight, X, Loader2, Mail, Copy, Check
} from 'lucide-react';
import toast from 'react-hot-toast';

interface WorkspaceMember {
  id: string;
  role: string;
  joinedAt: string;
  user: { id: string; name: string; email: string };
}

interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  plan: string;
  ownerId: string;
  owner: { id: string; name: string; email: string };
  members: WorkspaceMember[];
  userRole: string;
  memberCount: number;
  createdAt: string;
}

export default function WorkspacesPage() {
  const { t } = useTranslation();
  const { data: session } = useSession() || {};
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '' });
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [actionLoading, setActionLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const [copiedSlug, setCopiedSlug] = useState(false);

  const fetchWorkspaces = async () => {
    try {
      const res = await fetch('/api/workspaces', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setWorkspaces(data);
      }
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWorkspaces(); }, []);

  const handleCreate = async () => {
    if (!createForm.name.trim()) return;
    setActionLoading(true);
    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('workspace.newWorkspace') + ' ✓');
        setShowCreateModal(false);
        setCreateForm({ name: '', description: '' });
        fetchWorkspaces();
      } else {
        const data = await res.json();
        toast.error(data.error || t('errors.generic'));
      }
    } catch { toast.error(t('errors.generic')); }
    finally { setActionLoading(false); }
  };

  const handleUpdate = async () => {
    if (!selectedWorkspace || !editForm.name.trim()) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/workspaces/${selectedWorkspace.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('settings.profileUpdated'));
        setEditMode(false);
        fetchWorkspaces();
        const data = await res.json();
        setSelectedWorkspace(data);
      } else {
        const d = await res.json();
        toast.error(d.error || t('errors.generic'));
      }
    } catch { toast.error(t('errors.generic')); }
    finally { setActionLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('workspace.confirmDelete'))) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/workspaces/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('common.delete') + ' ✓');
        setSelectedWorkspace(null);
        fetchWorkspaces();
      } else {
        const d = await res.json();
        toast.error(d.error || t('errors.generic'));
      }
    } catch { toast.error(t('errors.generic')); }
    finally { setActionLoading(false); }
  };

  const handleInvite = async () => {
    if (!selectedWorkspace || !inviteEmail.trim()) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/workspaces/${selectedWorkspace.id}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('workspace.inviteMember') + ' ✓');
        setShowInviteModal(false);
        setInviteEmail('');
        setInviteRole('member');
        const wsRes = await fetch(`/api/workspaces/${selectedWorkspace.id}`, { credentials: 'include' });
        if (wsRes.ok) setSelectedWorkspace(await wsRes.json());
        fetchWorkspaces();
      } else {
        const d = await res.json();
        toast.error(d.error || t('errors.generic'));
      }
    } catch { toast.error(t('errors.generic')); }
    finally { setActionLoading(false); }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!selectedWorkspace) return;
    if (!confirm(t('workspace.removeMember') + '?')) return;
    try {
      const res = await fetch(`/api/workspaces/${selectedWorkspace.id}/members?userId=${userId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('common.remove') + ' ✓');
        const wsRes = await fetch(`/api/workspaces/${selectedWorkspace.id}`, { credentials: 'include' });
        if (wsRes.ok) setSelectedWorkspace(await wsRes.json());
        fetchWorkspaces();
      } else {
        const d = await res.json();
        toast.error(d.error || t('errors.generic'));
      }
    } catch { toast.error(t('errors.generic')); }
  };

  const roleIcon = (role: string) => {
    if (role === 'owner') return <Crown className="h-4 w-4 text-amber-500" />;
    if (role === 'admin') return <Shield className="h-4 w-4 text-blue-500" />;
    return <User className="h-4 w-4 text-gray-400" />;
  };

  const copySlug = (slug: string) => {
    navigator.clipboard.writeText(slug);
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 2000);
  };

  if (loading) {
    return (
      <MainLayout title={t('workspace.title')} subtitle={t('workspace.subtitle')}>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout title={t('workspace.title')} subtitle={t('workspace.subtitle')}>
      <div className="max-w-6xl mx-auto">
        {!selectedWorkspace ? (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">{t('workspace.title')}</h2>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('workspace.newWorkspace')}
              </Button>
            </div>

            {workspaces.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
                <Building2 className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t('workspace.noWorkspaces')}</h3>
                <p className="text-muted-foreground mb-6">{t('workspace.createFirst')}</p>
                <Button onClick={() => setShowCreateModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  {t('workspace.newWorkspace')}
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    onClick={() => {
                      setSelectedWorkspace(ws);
                      setEditForm({ name: ws.name, description: ws.description || '' });
                    }}
                    className="bg-white rounded-xl shadow-sm border p-5 text-left hover:shadow-md hover:border-primary/30 transition-all group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <h3 className="font-semibold text-base mb-1">{ws.name}</h3>
                    {ws.description && (
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{ws.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {ws.memberCount} {t('common.members').toLowerCase()}
                      </span>
                      <span className="flex items-center gap-1">
                        {roleIcon(ws.userRole)}
                        {ws.userRole}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div>
            <button
              onClick={() => { setSelectedWorkspace(null); setEditMode(false); }}
              className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-4"
            >
              ← {t('common.back')}
            </button>

            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="p-6 border-b bg-gradient-to-r from-primary/5 to-transparent">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    {editMode ? (
                      <div className="space-y-3">
                        <Input
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          className="font-semibold text-lg"
                        />
                        <Input
                          value={editForm.description}
                          onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                          placeholder={t('workspace.workspaceDescription')}
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleUpdate} disabled={actionLoading}>
                            {t('common.save')}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setEditMode(false)}>
                            {t('common.cancel')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h2 className="text-xl font-bold">{selectedWorkspace.name}</h2>
                        {selectedWorkspace.description && (
                          <p className="text-sm text-muted-foreground mt-1">{selectedWorkspace.description}</p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs bg-muted px-2 py-0.5 rounded font-mono">{selectedWorkspace.slug}</span>
                          <button onClick={() => copySlug(selectedWorkspace.slug)} className="text-muted-foreground hover:text-foreground">
                            {copiedSlug ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  {!editMode && ['owner', 'admin'].includes(selectedWorkspace.userRole) && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditMode(true)}>
                        <Settings className="h-4 w-4 mr-1" />
                        {t('common.edit')}
                      </Button>
                      {selectedWorkspace.userRole === 'owner' && (
                        <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-50" onClick={() => handleDelete(selectedWorkspace.id)}>
                          <Trash2 className="h-4 w-4 mr-1" />
                          {t('common.delete')}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    {t('workspace.members')} ({selectedWorkspace.members.length})
                  </h3>
                  {['owner', 'admin'].includes(selectedWorkspace.userRole) && (
                    <Button size="sm" onClick={() => setShowInviteModal(true)}>
                      <UserPlus className="h-4 w-4 mr-1" />
                      {t('workspace.inviteMember')}
                    </Button>
                  )}
                </div>

                <div className="space-y-2">
                  {selectedWorkspace.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center font-medium text-primary text-sm">
                          {member.user.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{member.user.name}</p>
                          <p className="text-xs text-muted-foreground">{member.user.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-white border">
                          {roleIcon(member.role)}
                          {member.role}
                        </span>
                        {['owner', 'admin'].includes(selectedWorkspace.userRole) &&
                          member.user.id !== selectedWorkspace.ownerId &&
                          member.user.id !== (session?.user as any)?.id && (
                          <button
                            onClick={() => handleRemoveMember(member.user.id)}
                            className="text-red-400 hover:text-red-600 p-1"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowCreateModal(false)}>
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-semibold mb-4">{t('workspace.newWorkspace')}</h3>
              <div className="space-y-4">
                <div>
                  <Label>{t('workspace.workspaceName')}</Label>
                  <Input
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    className="mt-1"
                    autoFocus
                  />
                </div>
                <div>
                  <Label>{t('workspace.workspaceDescription')}</Label>
                  <Input
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowCreateModal(false)}>{t('common.cancel')}</Button>
                <Button onClick={handleCreate} disabled={actionLoading || !createForm.name.trim()}>
                  {actionLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {t('common.create')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {showInviteModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowInviteModal(false)}>
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-semibold mb-4">{t('workspace.inviteMember')}</h3>
              <div className="space-y-4">
                <div>
                  <Label>{t('workspace.inviteByEmail')}</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="user@example.com"
                      className="pl-10"
                      autoFocus
                    />
                  </div>
                </div>
                <div>
                  <Label>{t('workspace.memberRole')}</Label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="member">{t('common.member')}</option>
                    <option value="admin">{t('common.admin')}</option>
                    <option value="viewer">{t('common.viewer')}</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowInviteModal(false)}>{t('common.cancel')}</Button>
                <Button onClick={handleInvite} disabled={actionLoading || !inviteEmail.trim()}>
                  {actionLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  <UserPlus className="h-4 w-4 mr-2" />
                  {t('workspace.inviteMember')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}