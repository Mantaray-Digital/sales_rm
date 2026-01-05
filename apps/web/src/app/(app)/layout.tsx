import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { AppShellWrapper } from '@/components/shell/AppShellWrapper';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/signin');
  }

  const user = {
    name: session.user.name || 'User',
    role: (session.user.role || 'Rep') as 'Admin' | 'Manager' | 'Rep',
    avatarUrl: session.user.image ?? undefined,
  };

  return <AppShellWrapper user={user}>{children}</AppShellWrapper>;
}
