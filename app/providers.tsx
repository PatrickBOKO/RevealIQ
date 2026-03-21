'use client';

import { SessionProvider } from 'next-auth/react';
import { ReactNode } from 'react';
import { Toaster } from 'react-hot-toast';
import ServiceWorkerRegister from '@/components/pwa/service-worker-register';
import { LanguageProvider } from '@/contexts/language-context';
import { WorkspaceProvider } from '@/contexts/workspace-context';
import { OnboardingProvider } from '@/contexts/onboarding-context';
import OnboardingModal from '@/components/onboarding/onboarding-modal';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <LanguageProvider>
        <WorkspaceProvider>
          <OnboardingProvider>
            {children}
            <OnboardingModal />
            <Toaster position="top-right" />
            <ServiceWorkerRegister />
          </OnboardingProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    </SessionProvider>
  );
}