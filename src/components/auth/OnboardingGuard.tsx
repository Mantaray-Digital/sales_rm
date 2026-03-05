'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/hooks/convex/useAuth';

interface OnboardingGuardProps {
  children: React.ReactNode;
}

export function OnboardingGuard({ children }: OnboardingGuardProps) {
  const router = useRouter();
  const currentUser = useCurrentUser();

  useEffect(() => {
    if (currentUser === undefined) return;
    
    if (currentUser === null) {
      router.push('/signin');
      return;
    }

    if (!currentUser.hasCompletedOnboarding) {
      router.push('/onboarding');
    }
  }, [currentUser, router]);

  if (currentUser === undefined) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-pulse text-zinc-500">Loading...</div>
      </div>
    );
  }

  if (currentUser === null || !currentUser.hasCompletedOnboarding) {
    return null;
  }

  return <>{children}</>;
}
