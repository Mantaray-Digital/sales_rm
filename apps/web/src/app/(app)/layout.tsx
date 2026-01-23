import { AppShellWrapper } from '@/components/shell/AppShellWrapper';
import { OnboardingGuard } from '@/components/auth/OnboardingGuard';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = {
    name: 'Test User',
    role: 'Admin' as const,
    avatarUrl: undefined,
  };

  return (
    <OnboardingGuard>
      <AppShellWrapper user={user} pendingApprovalsCount={0}>
        {children}
      </AppShellWrapper>
    </OnboardingGuard>
  );
}
