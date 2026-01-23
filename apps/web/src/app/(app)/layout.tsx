import { AppShellWrapper } from '@/components/shell/AppShellWrapper';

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
    <AppShellWrapper user={user} pendingApprovalsCount={0}>
      {children}
    </AppShellWrapper>
  );
}
