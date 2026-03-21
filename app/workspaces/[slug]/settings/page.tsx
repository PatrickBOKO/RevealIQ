'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useWorkspace, Workspace } from '@/contexts/workspace-context';
import toast from 'react-hot-toast';
import {
  Settings, Palette, Users, AlertTriangle, Upload, X, ChevronLeft,
  Shield, RefreshCw, Archive, Trash2, Check, Crown
} from 'lucide-react';

const TIMEZONES = [
  'UTC', 'Africa/Johannesburg', 'Africa/Lagos', 'Africa/Nairobi',
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Europe/Moscow', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore',
  'Asia/Tokyo', 'Asia/Shanghai', 'Australia/Sydney', 'Pacific/Auckland',
];

const CURRENCIES = [
  { code: 'ZAR', label: 'ZAR — South African Rand' },
  { code: 'USD', label: 'USD — US Dollar' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'GBP', label: 'GBP — British Pound' },
  { code: 'NGN', label: 'NGN — Nigerian Naira' },
  { code: 'KES', label: 'KES — Kenyan Shilling' },
  { code: 'GHS', label: 'GHS — Ghanaian Cedi' },
  { code: 'XOF', label: 'XOF — West African CFA Franc' },
  { code: 'AED', label: 'AED — UAE Dirham' },
  { code: 'INR', label: 'INR — Indian Rupee' },
  { code: 'BRL', label: 'BRL — Brazilian Real' },
  { code: 'CAD', label: 'CAD — Canadian Dollar' },
  { code: 'AUD', label: 'AUD — Australian Dollar' },
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'pt', label: 'Português' },
  { code: 'ar', label: 'العربية' },
];

const ACCENT_COLORS = [
  { value: '#6366f1', label: 'Indigo' },
  { value: '#8b5cf6', label: 'Violet' },
  { value: '#ec4899', label: 'Pink' },
  { value: '#f59e0b', label: 'Amber' },
  { value: '#10b981', label: 'Emerald' },
  { value: '#3b82f6', label: 'Blue' },
  { value: '#ef4444', label: 'Red' },
  { value: '#14b8a6', label: 'Teal' },
  { value: '#f97316', label: 'Orange' },
  { value: '#0ea5e9', label: 'Sky' },
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function PlanGateBadge({ label }: { label: string }) {
  return (
    <span className="ml-2 text-xs font-medium bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{label}+</span>
  );
}

export default function WorkspaceSettingsPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const {
    workspaces, currentWorkspace, setCurrentWorkspace,
    updateSettings, uploadLogo, removeLogo,
    addMember, removeMember, updateMemberRole,
    transferOwnership, archiveWorkspace, restoreWorkspace, deleteWorkspace,
    planLimits, planTier,
  } = useWorkspace();

  const workspace = workspaces.find((w) => w.slug === slug) || currentWorkspace;

  const [tab, setTab] = useState('general');
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const [accentColor, setAccentColor] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [currency, setCurrency] = useState('USD');
  const [language, setLanguage] = useState('en');
  const [fiscalYearStart, setFiscalYearStart] = useState(1);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');

  const [transferTarget, setTransferTarget] = useState('');
  const [showTransferConfirm, setShowTransferConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);

  useEffect(() => {
    if (workspace) {
      setName(workspace.name || '');
      setDescription(workspace.description || '');
      setAccentColor(workspace.accentColor || '');
      setTimezone(workspace.timezone || 'UTC');
      setCurrency(workspace.currency || 'USD');
      setLanguage(workspace.language || 'en');
      setFiscalYearStart(workspace.fiscalYearStart || 1);
      setLogoPreview(workspace.logoUrl || null);
    }
  }, [workspace?.id]);

  const isOwner = workspace?.userRole === 'owner';
  const canManage = workspace ? ['owner', 'admin'].includes(workspace.userRole) : false;

  const handleSaveGeneral = async () => {
    if (!workspace || !name.trim()) return;
    setSaving(true);
    const updated = await updateSettings(workspace.id, { name: name.trim(), description: description.trim() || undefined });
    setSaving(false);
    if (updated) toast.success('General settings saved');
    else toast.error('Failed to save settings');
  };

  const handleSaveBranding = async () => {
    if (!workspace) return;
    setSaving(true);
    if (logoFile) {
      const result = await uploadLogo(workspace.id, logoFile);
      if (!result.logoUrl) {
        toast.error(result.error || 'Failed to upload logo');
        setSaving(false);
        return;
      }
      setLogoFile(null);
    }
    const updated = await updateSettings(workspace.id, { accentColor: accentColor || undefined, timezone, currency, language, fiscalYearStart });
    setSaving(false);
    if (updated) toast.success('Branding settings saved');
    else toast.error('Failed to save branding');
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo must be under 2MB');
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleRemoveLogo = async () => {
    if (!workspace) return;
    if (logoFile) {
      setLogoFile(null);
      setLogoPreview(workspace.logoUrl || null);
      return;
    }
    const ok = await removeLogo(workspace.id);
    if (ok) { setLogoPreview(null); toast.success('Logo removed'); }
    else toast.error('Failed to remove logo');
  };

  const handleInvite = async () => {
    if (!workspace || !inviteEmail.trim()) return;
    setSaving(true);
    const result = await addMember(workspace.id, inviteEmail.trim(), inviteRole);
    setSaving(false);
    if (result.success) { setInviteEmail(''); toast.success('Member added'); }
    else toast.error(result.error || 'Failed to add member');
  };

  const handleRemoveMember = async (userId: string) => {
    if (!workspace) return;
    setSaving(true);
    const ok = await removeMember(workspace.id, userId);
    setSaving(false);
    if (ok) toast.success('Member removed');
    else toast.error('Failed to remove member');
  };

  const handleRoleChange = async (userId: string, role: string) => {
    if (!workspace) return;
    const ok = await updateMemberRole(workspace.id, userId, role);
    if (!ok) toast.error('Failed to update role');
    else toast.success('Role updated');
  };

  const handleTransfer = async () => {
    if (!workspace || !transferTarget) return;
    setSaving(true);
    const result = await transferOwnership(workspace.id, transferTarget);
    setSaving(false);
    if (result.success) {
      toast.success('Ownership transferred');
      setShowTransferConfirm(false);
      setTransferTarget('');
    } else {
      toast.error(result.error || 'Failed to transfer ownership');
    }
  };

  const handleArchive = async () => {
    if (!workspace) return;
    setSaving(true);
    const ok = workspace.isArchived
      ? await restoreWorkspace(workspace.id)
      : await archiveWorkspace(workspace.id);
    setSaving(false);
    if (ok) {
      toast.success(workspace.isArchived ? 'Workspace restored' : 'Workspace archived');
      setShowArchiveConfirm(false);
    } else {
      toast.error('Action failed');
    }
  };

  const handleDelete = async () => {
    if (!workspace || deleteConfirmText !== workspace.name) return;
    setSaving(true);
    const ok = await deleteWorkspace(workspace.id);
    setSaving(false);
    if (ok) {
      toast.success('Workspace deleted');
      router.push('/workspaces');
    } else {
      toast.error('Failed to delete workspace');
    }
  };

  if (!workspace) {
    return (
      <MainLayout title="Workspace Settings">
        <div className="py-16 text-center text-gray-500">Workspace not found.</div>
      </MainLayout>
    );
  }

  const otherMembers = workspace.members.filter((m) => m.user.id !== workspace.ownerId && m.role !== 'owner');

  return (
    <MainLayout title={`${workspace.name} — Settings`} subtitle="Manage this workspace's configuration">
      <div className="max-w-4xl mx-auto space-y-6">

        <button
          onClick={() => router.push('/workspaces')}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Workspaces
        </button>

        <div className="flex items-center gap-4">
          {workspace.logoUrl ? (
            <img src={workspace.logoUrl} alt={workspace.name} className="w-12 h-12 rounded-xl object-cover" />
          ) : (
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-lg font-bold"
              style={{ backgroundColor: workspace.accentColor || '#6366f1' }}
            >
              {workspace.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{workspace.name}</h1>
            <p className="text-sm text-gray-500 capitalize">{workspace.userRole} · {workspace.memberCount} member{workspace.memberCount !== 1 ? 's' : ''}</p>
          </div>
          {workspace.isArchived && (
            <span className="ml-auto text-xs font-medium bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full">Archived</span>
          )}
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full justify-start h-auto p-0 bg-transparent border-b border-gray-200 rounded-none gap-0 mb-6">
            {[
              { id: 'general', icon: Settings, label: 'General' },
              { id: 'branding', icon: Palette, label: 'Branding' },
              { id: 'members', icon: Users, label: 'Members' },
              { id: 'danger', icon: AlertTriangle, label: 'Danger Zone' },
            ].map(({ id, icon: Icon, label }) => (
              <TabsTrigger
                key={id}
                value={id}
                className="flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-none border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 data-[state=inactive]:border-transparent data-[state=inactive]:text-gray-500 data-[state=inactive]:hover:text-gray-800 transition-colors bg-transparent shadow-none"
              >
                <Icon className="w-4 h-4" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ─── GENERAL TAB ─── */}
          <TabsContent value="general">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-100">
                <h2 className="text-base font-semibold text-gray-900">General Information</h2>
                <p className="mt-0.5 text-sm text-gray-500">The workspace name and description visible to all members.</p>
              </div>
              <div className="px-6 py-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Workspace Name <span className="text-red-500">*</span></label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. EMEA Sales"
                    disabled={!canManage}
                    className="max-w-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief description of this workspace's purpose..."
                    rows={3}
                    disabled={!canManage}
                    className="max-w-lg"
                  />
                </div>
                <div className="pt-2 flex items-center gap-3">
                  <Button onClick={handleSaveGeneral} disabled={saving || !canManage || !name.trim()}>
                    {saving ? 'Saving…' : 'Save Changes'}
                  </Button>
                  <p className="text-xs text-gray-400">Slug: <code className="bg-gray-100 px-1 py-0.5 rounded">{workspace.slug}</code></p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ─── BRANDING TAB ─── */}
          <TabsContent value="branding">
            <div className="space-y-5">
              {!planLimits.canUseWorkspaceBranding && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex items-start gap-3">
                  <Shield className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">Branding is available on Starter plan and above</p>
                    <p className="text-xs text-amber-600 mt-0.5">Upgrade to customize your workspace logo, colors, and regional settings.</p>
                    <Button size="sm" className="mt-3 bg-amber-600 hover:bg-amber-700 text-white" onClick={() => router.push('/billing')}>
                      Upgrade Plan
                    </Button>
                  </div>
                </div>
              )}

              <div className={`bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden ${!planLimits.canUseWorkspaceBranding ? 'opacity-60 pointer-events-none' : ''}`}>
                <div className="px-6 py-5 border-b border-gray-100">
                  <h2 className="text-base font-semibold text-gray-900">Workspace Logo</h2>
                  <p className="mt-0.5 text-sm text-gray-500">PNG, JPG, WebP, or SVG. Max 2MB.</p>
                </div>
                <div className="px-6 py-6 flex items-center gap-6">
                  <div className="shrink-0">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo" className="w-20 h-20 rounded-xl object-cover border border-gray-200" />
                    ) : (
                      <div
                        className="w-20 h-20 rounded-xl flex items-center justify-center text-white text-2xl font-bold"
                        style={{ backgroundColor: accentColor || '#6366f1' }}
                      >
                        {workspace.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                    <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={!canManage}>
                      <Upload className="w-4 h-4 mr-2" />
                      {logoPreview ? 'Change Logo' : 'Upload Logo'}
                    </Button>
                    {logoPreview && (
                      <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={handleRemoveLogo} disabled={!canManage}>
                        <X className="w-4 h-4 mr-2" />
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className={`bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden ${!planLimits.canUseWorkspaceBranding ? 'opacity-60 pointer-events-none' : ''}`}>
                <div className="px-6 py-5 border-b border-gray-100">
                  <h2 className="text-base font-semibold text-gray-900">Accent Color</h2>
                  <p className="mt-0.5 text-sm text-gray-500">Used for workspace avatars and highlights.</p>
                </div>
                <div className="px-6 py-6">
                  <div className="flex flex-wrap gap-3">
                    {ACCENT_COLORS.map((c) => (
                      <button
                        key={c.value}
                        title={c.label}
                        onClick={() => setAccentColor(c.value)}
                        disabled={!canManage}
                        className="w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
                        style={{ backgroundColor: c.value }}
                      >
                        {accentColor === c.value && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                      </button>
                    ))}
                    <div className="flex items-center gap-2 ml-2">
                      <label className="text-sm text-gray-500">Custom:</label>
                      <input
                        type="color"
                        value={accentColor || '#6366f1'}
                        onChange={(e) => setAccentColor(e.target.value)}
                        disabled={!canManage}
                        className="w-9 h-9 rounded-full border-0 cursor-pointer bg-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className={`bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden ${!planLimits.canUseWorkspaceBranding ? 'opacity-60 pointer-events-none' : ''}`}>
                <div className="px-6 py-5 border-b border-gray-100">
                  <h2 className="text-base font-semibold text-gray-900">Regional Settings</h2>
                  <p className="mt-0.5 text-sm text-gray-500">Timezone, currency, language, and fiscal year for this workspace.</p>
                </div>
                <div className="px-6 py-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Timezone</label>
                    <Select value={timezone} onValueChange={setTimezone} disabled={!canManage}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent className="max-h-64">
                        {TIMEZONES.map((tz) => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Currency</label>
                    <Select value={currency} onValueChange={setCurrency} disabled={!canManage}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Language</label>
                    <Select value={language} onValueChange={setLanguage} disabled={!canManage}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Fiscal Year Starts</label>
                    <Select value={String(fiscalYearStart)} onValueChange={(v) => setFiscalYearStart(Number(v))} disabled={!canManage}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {MONTHS.map((m, i) => <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <Button onClick={handleSaveBranding} disabled={saving || !canManage}>
                    {saving ? 'Saving…' : 'Save Branding'}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ─── MEMBERS TAB ─── */}
          <TabsContent value="members">
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-gray-900">Team Members</h2>
                      <p className="mt-0.5 text-sm text-gray-500">{workspace.memberCount} / {planLimits.maxWorkspaceMembers === Infinity ? '∞' : planLimits.maxWorkspaceMembers} members on {planTier} plan</p>
                    </div>
                  </div>
                </div>

                {canManage && (
                  <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/60">
                    <p className="text-sm font-medium text-gray-700 mb-3">Add Member</p>
                    <div className="flex flex-wrap gap-3 items-end">
                      <div className="flex-1 min-w-48">
                        <Input
                          type="email"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder="colleague@company.com"
                          onKeyDown={(e) => e.key === 'Enter' && handleInvite()}
                        />
                      </div>
                      <div className="w-40">
                        <Select value={inviteRole} onValueChange={setInviteRole}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="member">Member</SelectItem>
                            <SelectItem value="viewer">Viewer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button onClick={handleInvite} disabled={saving || !inviteEmail.trim()}>Add Member</Button>
                    </div>
                  </div>
                )}

                <div className="divide-y divide-gray-100">
                  {workspace.members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-sm">
                          {member.user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-medium text-gray-900">{member.user.name}</p>
                            {member.role === 'owner' && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                          </div>
                          <p className="text-xs text-gray-500">{member.user.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {canManage && member.role !== 'owner' ? (
                          <Select value={member.role} onValueChange={(role) => handleRoleChange(member.user.id, role)}>
                            <SelectTrigger className="h-8 text-xs w-28"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="member">Member</SelectItem>
                              <SelectItem value="viewer">Viewer</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-xs text-gray-500 capitalize px-2 py-1 bg-gray-100 rounded-md">{member.role}</span>
                        )}
                        {canManage && member.role !== 'owner' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 px-2"
                            onClick={() => handleRemoveMember(member.user.id)}
                            disabled={saving}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ─── DANGER ZONE TAB ─── */}
          <TabsContent value="danger">
            <div className="space-y-4">

              {/* Transfer Ownership */}
              {isOwner && planLimits.canTransferOwnership && (
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-5 border-b border-gray-100">
                    <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                      <Crown className="w-4 h-4 text-amber-500" />
                      Transfer Ownership
                    </h2>
                    <p className="mt-0.5 text-sm text-gray-500">Transfer this workspace to another member. You will become an Admin.</p>
                  </div>
                  <div className="px-6 py-5">
                    {!showTransferConfirm ? (
                      <Button variant="outline" onClick={() => setShowTransferConfirm(true)}>Transfer Ownership…</Button>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-700 font-medium">Select the new owner:</p>
                        <Select value={transferTarget} onValueChange={setTransferTarget}>
                          <SelectTrigger className="max-w-xs"><SelectValue placeholder="Choose a member…" /></SelectTrigger>
                          <SelectContent>
                            {workspace.members
                              .filter((m) => m.role !== 'owner')
                              .map((m) => (
                                <SelectItem key={m.user.id} value={m.user.id}>{m.user.name} ({m.user.email})</SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <div className="flex gap-2">
                          <Button variant="destructive" onClick={handleTransfer} disabled={saving || !transferTarget}>
                            {saving ? 'Transferring…' : 'Confirm Transfer'}
                          </Button>
                          <Button variant="outline" onClick={() => { setShowTransferConfirm(false); setTransferTarget(''); }}>Cancel</Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Archive Workspace */}
              {isOwner && planLimits.canArchiveWorkspace && (
                <div className="bg-white rounded-2xl border border-yellow-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-5 border-b border-yellow-100 bg-yellow-50/40">
                    <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                      <Archive className="w-4 h-4 text-yellow-600" />
                      {workspace.isArchived ? 'Restore Workspace' : 'Archive Workspace'}
                    </h2>
                    <p className="mt-0.5 text-sm text-gray-500">
                      {workspace.isArchived
                        ? 'This workspace is currently archived. Restore it to make it active again.'
                        : 'Archived workspaces are hidden from the selector but data is preserved. You can restore at any time.'}
                    </p>
                  </div>
                  <div className="px-6 py-5">
                    {!showArchiveConfirm ? (
                      <Button variant="outline" className="border-yellow-300 text-yellow-700 hover:bg-yellow-50" onClick={() => setShowArchiveConfirm(true)}>
                        <Archive className="w-4 h-4 mr-2" />
                        {workspace.isArchived ? 'Restore Workspace' : 'Archive Workspace'}
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-yellow-800 font-medium">
                          Are you sure you want to {workspace.isArchived ? 'restore' : 'archive'} <strong>{workspace.name}</strong>?
                        </p>
                        <div className="flex gap-2">
                          <Button variant="outline" className="border-yellow-300 text-yellow-700" onClick={handleArchive} disabled={saving}>
                            {saving ? 'Processing…' : 'Yes, confirm'}
                          </Button>
                          <Button variant="ghost" onClick={() => setShowArchiveConfirm(false)}>Cancel</Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Delete Workspace */}
              {isOwner && (
                <div className="bg-white rounded-2xl border border-red-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-5 border-b border-red-100 bg-red-50/40">
                    <h2 className="text-base font-semibold text-red-700 flex items-center gap-2">
                      <Trash2 className="w-4 h-4" />
                      Delete Workspace
                    </h2>
                    <p className="mt-0.5 text-sm text-gray-500">
                      Permanently delete this workspace and all its data. <strong>This cannot be undone.</strong>
                    </p>
                  </div>
                  <div className="px-6 py-5">
                    {!showDeleteConfirm ? (
                      <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>Delete this Workspace</Button>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-red-800">
                          Type <strong>{workspace.name}</strong> to confirm deletion:
                        </p>
                        <Input
                          value={deleteConfirmText}
                          onChange={(e) => setDeleteConfirmText(e.target.value)}
                          placeholder={workspace.name}
                          className="max-w-xs border-red-300 focus:ring-red-400"
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={saving || deleteConfirmText !== workspace.name}
                          >
                            {saving ? 'Deleting…' : 'Delete Permanently'}
                          </Button>
                          <Button variant="outline" onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(''); }}>Cancel</Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {!isOwner && (
                <div className="bg-gray-50 border border-gray-200 rounded-2xl px-6 py-10 text-center text-gray-400 text-sm">
                  Only the workspace owner can access the danger zone.
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
