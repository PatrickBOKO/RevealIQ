'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { PLAN_LIMITS, PlanLimits, PlanTier } from '@/lib/plans';

export interface WorkspaceMember {
  id: string;
  role: string;
  user: { id: string; name: string; email: string };
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  ownerId: string;
  plan: string;
  userRole: string;
  memberCount: number;
  owner: { id: string; name: string; email: string };
  members: WorkspaceMember[];
  logoUrl?: string | null;
  accentColor?: string | null;
  timezone: string;
  currency: string;
  language: string;
  fiscalYearStart: number;
  isArchived: boolean;
  archivedAt?: string | null;
}

export interface WorkspaceUsageItem {
  used: number;
  limit: number;
}

export interface WorkspaceUsage {
  plan: PlanTier;
  usage: {
    contacts: WorkspaceUsageItem;
    deals: WorkspaceUsageItem;
    organizations: WorkspaceUsageItem;
    members: WorkspaceUsageItem;
  };
}

interface WorkspaceContextType {
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  isLoading: boolean;
  planLimits: PlanLimits;
  planTier: PlanTier;
  canManage: boolean;
  isViewer: boolean;
  refreshWorkspaces: () => Promise<void>;
  createWorkspace: (name: string, description?: string) => Promise<{ workspace: Workspace | null; error?: string }>;
  updateWorkspace: (workspaceId: string, name: string, description?: string) => Promise<Workspace | null>;
  deleteWorkspace: (workspaceId: string) => Promise<boolean>;
  addMember: (workspaceId: string, email: string, role?: string) => Promise<{ success: boolean; error?: string }>;
  removeMember: (workspaceId: string, userId: string) => Promise<boolean>;
  updateMemberRole: (workspaceId: string, userId: string, role: string) => Promise<boolean>;
  updateSettings: (workspaceId: string, settings: Partial<Pick<Workspace, 'name' | 'description' | 'accentColor' | 'timezone' | 'currency' | 'language' | 'fiscalYearStart'>>) => Promise<Workspace | null>;
  uploadLogo: (workspaceId: string, file: File) => Promise<{ logoUrl: string | null; error?: string }>;
  removeLogo: (workspaceId: string) => Promise<boolean>;
  transferOwnership: (workspaceId: string, newOwnerId: string) => Promise<{ success: boolean; error?: string }>;
  archiveWorkspace: (workspaceId: string) => Promise<boolean>;
  restoreWorkspace: (workspaceId: string) => Promise<boolean>;
  fetchUsage: (workspaceId: string) => Promise<WorkspaceUsage | null>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const STORAGE_KEY = 'revealiq-current-workspace';

const DEFAULT_LIMITS = PLAN_LIMITS['free'];

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { status } = useSession() || {};
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspaceState] = useState<Workspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [planLimits, setPlanLimits] = useState<PlanLimits>(DEFAULT_LIMITS);
  const [planTier, setPlanTier] = useState<PlanTier>('free');

  const canManage = currentWorkspace
    ? ['owner', 'admin'].includes(currentWorkspace.userRole)
    : false;
  const isViewer = currentWorkspace?.userRole === 'viewer';

  const fetchPlan = async () => {
    try {
      const res = await fetch('/api/billing/plan');
      if (res.ok) {
        const data = await res.json();
        const tier = (data.plan as PlanTier) || 'free';
        setPlanTier(tier);
        setPlanLimits(PLAN_LIMITS[tier] || DEFAULT_LIMITS);
      }
    } catch {
      // default remains free
    }
  };

  const fetchWorkspaces = async (): Promise<Workspace[]> => {
    try {
      const res = await fetch('/api/workspaces');
      if (res.ok) {
        const data: Workspace[] = await res.json();
        setWorkspaces(data);
        return data;
      }
    } catch (error) {
      console.error('Error fetching workspaces:', error);
    }
    setWorkspaces([]);
    return [];
  };

  const setCurrentWorkspace = (workspace: Workspace | null) => {
    setCurrentWorkspaceState(workspace);
    if (workspace) {
      localStorage.setItem(STORAGE_KEY, workspace.id);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const syncCurrentWorkspace = (workspaceList: Workspace[]) => {
    if (workspaceList.length === 0) {
      setCurrentWorkspace(null);
      return;
    }
    const preferredId = currentWorkspace?.id || localStorage.getItem(STORAGE_KEY);
    const preferredWorkspace = preferredId
      ? workspaceList.find((ws) => ws.id === preferredId)
      : null;
    setCurrentWorkspace(preferredWorkspace || workspaceList[0]);
  };

  const refreshWorkspaces = async () => {
    setIsLoading(true);
    const workspaceList = await fetchWorkspaces();
    syncCurrentWorkspace(workspaceList);
    setIsLoading(false);
  };

  useEffect(() => {
    if (status === 'authenticated') {
      const init = async () => {
        const [ws] = await Promise.all([fetchWorkspaces(), fetchPlan()]);
        const savedId = localStorage.getItem(STORAGE_KEY);
        if (savedId && ws.length > 0) {
          const saved = ws.find((w) => w.id === savedId);
          setCurrentWorkspaceState(saved || ws[0]);
          if (!saved) localStorage.setItem(STORAGE_KEY, ws[0].id);
        } else if (ws.length > 0) {
          setCurrentWorkspace(ws[0]);
        }
        setIsLoading(false);
      };
      init();
    } else if (status === 'unauthenticated') {
      setIsLoading(false);
    }
  }, [status]);

  const createWorkspace = async (
    name: string,
    description?: string
  ): Promise<{ workspace: Workspace | null; error?: string }> => {
    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });
      if (res.ok) {
        const workspace: Workspace = await res.json();
        setWorkspaces((prev) => [...prev, workspace]);
        setCurrentWorkspace(workspace);
        return { workspace };
      }
      const data = await res.json().catch(() => ({}));
      return { workspace: null, error: data.error || 'Failed to create workspace' };
    } catch (error) {
      console.error('Error creating workspace:', error);
      return { workspace: null, error: 'Failed to create workspace' };
    }
  };

  const updateWorkspace = async (
    workspaceId: string,
    name: string,
    description?: string
  ): Promise<Workspace | null> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });
      if (res.ok) {
        const workspace: Workspace = await res.json();
        setWorkspaces((prev) => prev.map((item) => (item.id === workspaceId ? workspace : item)));
        if (currentWorkspace?.id === workspaceId) setCurrentWorkspace(workspace);
        return workspace;
      }
    } catch (error) {
      console.error('Error updating workspace:', error);
    }
    return null;
  };

  const updateSettings = async (
    workspaceId: string,
    settings: Partial<Pick<Workspace, 'name' | 'description' | 'accentColor' | 'timezone' | 'currency' | 'language' | 'fiscalYearStart'>>
  ): Promise<Workspace | null> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        const workspace: Workspace = await res.json();
        setWorkspaces((prev) => prev.map((item) => (item.id === workspaceId ? workspace : item)));
        if (currentWorkspace?.id === workspaceId) setCurrentWorkspace(workspace);
        return workspace;
      }
    } catch (error) {
      console.error('Error updating workspace settings:', error);
    }
    return null;
  };

  const uploadLogo = async (workspaceId: string, file: File): Promise<{ logoUrl: string | null; error?: string }> => {
    try {
      const formData = new FormData();
      formData.append('logo', file);
      const res = await fetch(`/api/workspaces/${workspaceId}/logo`, { method: 'POST', body: formData });
      if (res.ok) {
        const data = await res.json();
        setWorkspaces((prev) =>
          prev.map((item) => (item.id === workspaceId ? { ...item, logoUrl: data.logoUrl } : item))
        );
        if (currentWorkspace?.id === workspaceId) {
          setCurrentWorkspace({ ...currentWorkspace, logoUrl: data.logoUrl });
        }
        return { logoUrl: data.logoUrl };
      }
      const data = await res.json().catch(() => ({}));
      return { logoUrl: null, error: data.error || 'Failed to upload logo' };
    } catch (error) {
      console.error('Error uploading logo:', error);
      return { logoUrl: null, error: 'Failed to upload logo' };
    }
  };

  const removeLogo = async (workspaceId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/logo`, { method: 'DELETE' });
      if (res.ok) {
        setWorkspaces((prev) =>
          prev.map((item) => (item.id === workspaceId ? { ...item, logoUrl: null } : item))
        );
        if (currentWorkspace?.id === workspaceId) {
          setCurrentWorkspace({ ...currentWorkspace, logoUrl: null });
        }
        return true;
      }
    } catch (error) {
      console.error('Error removing logo:', error);
    }
    return false;
  };

  const deleteWorkspace = async (workspaceId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, { method: 'DELETE' });
      if (res.ok) {
        const workspaceList = await fetchWorkspaces();
        syncCurrentWorkspace(workspaceList);
        return true;
      }
    } catch (error) {
      console.error('Error deleting workspace:', error);
    }
    return false;
  };

  const addMember = async (
    workspaceId: string,
    email: string,
    role = 'member'
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role }),
      });
      if (res.ok) {
        const workspaceRes = await fetch(`/api/workspaces/${workspaceId}`);
        if (workspaceRes.ok) {
          const workspace: Workspace = await workspaceRes.json();
          setWorkspaces((prev) => prev.map((item) => (item.id === workspaceId ? workspace : item)));
          if (currentWorkspace?.id === workspaceId) setCurrentWorkspace(workspace);
        } else {
          const wsList = await fetchWorkspaces();
          syncCurrentWorkspace(wsList);
        }
        return { success: true };
      }
      const data = await res.json().catch(() => ({}));
      return { success: false, error: data.error || 'Failed to add member' };
    } catch (error) {
      console.error('Error adding member:', error);
      return { success: false, error: 'Failed to add member' };
    }
  };

  const removeMember = async (workspaceId: string, userId: string): Promise<boolean> => {
    try {
      const res = await fetch(
        `/api/workspaces/${workspaceId}/members?userId=${encodeURIComponent(userId)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        const wsList = await fetchWorkspaces();
        syncCurrentWorkspace(wsList);
        return true;
      }
    } catch (error) {
      console.error('Error removing member:', error);
    }
    return false;
  };

  const updateMemberRole = async (
    workspaceId: string,
    userId: string,
    role: string
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      });
      if (res.ok) {
        const wsList = await fetchWorkspaces();
        syncCurrentWorkspace(wsList);
        return true;
      }
    } catch (error) {
      console.error('Error updating member role:', error);
    }
    return false;
  };

  const transferOwnership = async (workspaceId: string, newOwnerId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newOwnerId }),
      });
      if (res.ok) {
        const wsList = await fetchWorkspaces();
        syncCurrentWorkspace(wsList);
        return { success: true };
      }
      const data = await res.json().catch(() => ({}));
      return { success: false, error: data.error || 'Failed to transfer ownership' };
    } catch (error) {
      console.error('Error transferring ownership:', error);
      return { success: false, error: 'Failed to transfer ownership' };
    }
  };

  const archiveWorkspace = async (workspaceId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/archive`, { method: 'POST' });
      if (res.ok) {
        const wsList = await fetchWorkspaces();
        syncCurrentWorkspace(wsList);
        return true;
      }
    } catch (error) {
      console.error('Error archiving workspace:', error);
    }
    return false;
  };

  const restoreWorkspace = async (workspaceId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restore: true }),
      });
      if (res.ok) {
        const wsList = await fetchWorkspaces();
        syncCurrentWorkspace(wsList);
        return true;
      }
    } catch (error) {
      console.error('Error restoring workspace:', error);
    }
    return false;
  };

  const fetchUsage = async (workspaceId: string): Promise<WorkspaceUsage | null> => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/usage`);
      if (res.ok) return await res.json();
    } catch (error) {
      console.error('Error fetching workspace usage:', error);
    }
    return null;
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        currentWorkspace,
        setCurrentWorkspace,
        isLoading,
        planLimits,
        planTier,
        canManage,
        isViewer,
        refreshWorkspaces,
        createWorkspace,
        updateWorkspace,
        deleteWorkspace,
        addMember,
        removeMember,
        updateMemberRole,
        updateSettings,
        uploadLogo,
        removeLogo,
        transferOwnership,
        archiveWorkspace,
        restoreWorkspace,
        fetchUsage,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
}
