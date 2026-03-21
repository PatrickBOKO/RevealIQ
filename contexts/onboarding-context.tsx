'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';

interface OnboardingContextValue {
  isOpen: boolean;
  openOnboarding: () => void;
  closeOnboarding: () => void;
  markComplete: () => void;
}

const OnboardingContext = createContext<OnboardingContextValue>({
  isOpen: false,
  openOnboarding: () => {},
  closeOnboarding: () => {},
  markComplete: () => {},
});

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status, update } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const checkedRef = useRef(false);

  useEffect(() => {
    if (status !== 'authenticated') return;
    if (checkedRef.current) return;
    checkedRef.current = true;

    // Always ask the DB directly — JWT can be stale
    fetch('/api/user/onboarding-seen')
      .then(res => res.json())
      .then((data: { hasSeenOnboarding: boolean }) => {
        if (data.hasSeenOnboarding) return;

        // User has never seen onboarding — write to DB first, then show
        fetch('/api/user/onboarding-seen', { method: 'POST' })
          .then(res => {
            if (!res.ok) console.error('[Onboarding] POST failed', res.status);
            else update({ hasSeenOnboarding: true }).catch(() => {});
          })
          .catch(err => console.error('[Onboarding] POST error:', err));

        setTimeout(() => setIsOpen(true), 800);
      })
      .catch(err => console.error('[Onboarding] GET error:', err));
  }, [status, update]);

  const close = useCallback(() => setIsOpen(false), []);

  const openOnboarding = useCallback(() => {
    fetch('/api/user/onboarding-seen', { method: 'POST' }).catch(() => {});
    setIsOpen(true);
  }, []);

  return (
    <OnboardingContext.Provider value={{ isOpen, openOnboarding, closeOnboarding: close, markComplete: close }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  return useContext(OnboardingContext);
}
