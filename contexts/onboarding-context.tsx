'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!session?.user?.id) return;
    const key = `onboarding_done_${session.user.id}`;
    const done = localStorage.getItem(key);
    if (!done) {
      const timer = setTimeout(() => setIsOpen(true), 800);
      return () => clearTimeout(timer);
    }
  }, [session?.user?.id]);

  const openOnboarding = useCallback(() => setIsOpen(true), []);
  const closeOnboarding = useCallback(() => setIsOpen(false), []);

  const markComplete = useCallback(() => {
    if (session?.user?.id) {
      localStorage.setItem(`onboarding_done_${session.user.id}`, '1');
    }
    setIsOpen(false);
  }, [session?.user?.id]);

  return (
    <OnboardingContext.Provider value={{ isOpen, openOnboarding, closeOnboarding, markComplete }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  return useContext(OnboardingContext);
}
