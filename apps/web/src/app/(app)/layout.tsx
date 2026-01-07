import { redirect } from 'next/navigation';
import { auth, signOut } from '@/auth';
import { AppShellWrapper } from '@/components/shell/AppShellWrapper';
import { getPendingCount } from './pending-approvals/actions';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/signin');
  }

  // Check for session errors (e.g., token invalidation due to role change)
  if (session.error === 'RefreshTokenError') {
    redirect('/signin?error=SessionExpired');
  }

  const userRole = session.user.role || 'REP';
  const isManagerOrAdmin = userRole === 'ADMIN' || userRole === 'MANAGER';

  // Fetch pending approvals count for managers/admins
  let pendingApprovalsCount = 0;
  if (isManagerOrAdmin) {
    try {
      pendingApprovalsCount = await getPendingCount();
    } catch {
      // Silently fail - count will be 0
    }
  }

  const user = {
    name: session.user.name || 'User',
    role: (userRole === 'ADMIN' ? 'Admin' : userRole === 'MANAGER' ? 'Manager' : 'Rep') as 'Admin' | 'Manager' | 'Rep',
    avatarUrl: session.user.image ?? undefined,
  };

  return (
    <AppShellWrapper user={user} pendingApprovalsCount={pendingApprovalsCount}>
      {children}
    </AppShellWrapper>
  );
}
