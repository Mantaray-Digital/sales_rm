'use client';

import { AppShellWrapper } from '@/components/shell/AppShellWrapper';
import { OnboardingGuard } from '@/components/auth/OnboardingGuard';
import { useCurrentUser, useSessionLifecycle } from '@/hooks/convex/useAuth';

interface AppLayoutClientProps {
  children: React.ReactNode;
}

export function AppLayoutClient({ children }: AppLayoutClientProps) {
  const currentUser = useCurrentUser();
  useSessionLifecycle();

  const mapRole = (role: string | undefined): 'Admin' | 'Manager' | 'Rep' => {
    switch (role) {
      case 'ADMIN':
        return 'Admin';
      case 'MANAGER':
        return 'Manager';
      case 'REP':
      default:
        return 'Rep';
    }
  };

  const user = currentUser
    ? {
        name: currentUser.name,
        role: mapRole(currentUser.role),
        avatarUrl: currentUser.avatarUrl,
      }
    : {
        name: '',
        role: 'Rep' as const,
        avatarUrl: undefined,
      };

  const pendingApprovalsCount = 0;

  return (
    <OnboardingGuard>
      <AppShellWrapper user={user} pendingApprovalsCount={pendingApprovalsCount}>
        {children}
      </AppShellWrapper>
    </OnboardingGuard>
  );
}
