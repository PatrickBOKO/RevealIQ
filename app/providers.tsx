'use client';

import { SessionProvider } from 'next-auth/react';
import { useState, useEffect, ReactNode } from 'react';
import { Toaster } from 'react-hot-toast';
import ServiceWorkerRegister from '@/components/pwa/service-worker-register';
import { LanguageProvider } from '@/contexts/language-context';
import { WorkspaceProvider } from '@/contexts/workspace-context';

export default function Providers({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <SessionProvider>
      <LanguageProvider>
        <WorkspaceProvider>
          {children}
          <Toaster position="top-right" />
          <ServiceWorkerRegister />
        </WorkspaceProvider>
      </LanguageProvider>
    </SessionProvider>
  );
}