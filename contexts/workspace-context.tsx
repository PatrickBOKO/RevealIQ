'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSession } from 'next-auth/react';

interface Workspace {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  ownerId: string;
  plan: string;
  userRole: string;
  memberCount: number;
  owner: { id: string; name: string; email: string };
  members: Array<{
    id: string;
    role: string;
    user: { id: string; name: string; email: string };
  }>;
}

interface WorkspaceContextType {
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  isLoading: boolean;
  refreshWorkspaces: () => Promise<void>;
  createWorkspace: (name: string, description?: string) => Promise<Workspace | null>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const STORAGE_KEY = 'revealiq-current-workspace';

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession() || {};
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspaceState] = useState<Workspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchWorkspaces = async () => {
    try {
      const res = await fetch('/api/workspaces');
      if (res.ok) {
        const data = await res.json();
        setWorkspaces(data);
        return data;
      }
    } catch (error) {
      console.error('Error fetching workspaces:', error);
    }
    return [];
  };

  const refreshWorkspaces = async () => {
    setIsLoading(true);
    await fetchWorkspaces();
    setIsLoading(false);
  };

  useEffect(() => {
    if (status === 'authenticated') {
      const init = async () => {
        const ws = await fetchWorkspaces();
        
        // Try to restore saved workspace
        const savedId = localStorage.getItem(STORAGE_KEY);
        if (savedId && ws.length > 0) {
          const saved = ws.find((w: Workspace) => w.id === savedId);
          if (saved) {
            setCurrentWorkspaceState(saved);
          } else {
            setCurrentWorkspaceState(ws[0]);
          }
        } else if (ws.length > 0) {
          setCurrentWorkspaceState(ws[0]);
        }
        
        setIsLoading(false);
      };
      init();
    } else if (status === 'unauthenticated') {
      setIsLoading(false);
    }
  }, [status]);

  const setCurrentWorkspace = (workspace: Workspace | null) => {
    setCurrentWorkspaceState(workspace);
    if (workspace) {
      localStorage.setItem(STORAGE_KEY, workspace.id);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const createWorkspace = async (name: string, description?: string): Promise<Workspace | null> => {
    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });

      if (res.ok) {
        const workspace = await res.json();
        setWorkspaces((prev) => [...prev, workspace]);
        setCurrentWorkspace(workspace);
        return workspace;
      }
    } catch (error) {
      console.error('Error creating workspace:', error);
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
        refreshWorkspaces,
        createWorkspace,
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
