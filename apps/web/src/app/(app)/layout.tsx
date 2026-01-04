import { redirect } from 'next/navigation';
import { auth, signOut } from '@/auth';
import { AppShell, type NavigationItem } from '@/components/shell/AppShell';
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  Activity,
  BarChart3,
} from 'lucide-react';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/signin');
  }

  const navigationItems: NavigationItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
      isActive: false,
    },
    {
      label: 'Contacts',
      href: '/contacts',
      icon: <Users className="w-5 h-5" />,
      badge: 0, // Will be updated with real counts in Milestone 3
    },
    {
      label: 'Pipeline',
      href: '/pipeline',
      icon: <TrendingUp className="w-5 h-5" />,
      badge: 0, // Will be updated with real counts in Milestone 4
    },
    {
      label: 'Activities',
      href: '/activities',
      icon: <Activity className="w-5 h-5" />,
      badge: 0, // Will be updated with real counts in Milestone 5
    },
    {
      label: 'Analytics',
      href: '/analytics',
      icon: <BarChart3 className="w-5 h-5" />,
    },
  ];

  const user = {
    name: session.user.name || 'User',
    role: (session.user.role || 'Rep') as 'Admin' | 'Manager' | 'Rep',
    avatarUrl: session.user.image,
  };

  const handleLogout = async () => {
    'use server';
    await signOut({ redirectTo: '/signin' });
  };

  return (
    <AppShell
      navigationItems={navigationItems}
      user={user}
      onLogout={handleLogout}
      onSearch={() => {
        // Command palette implementation - Coming in later milestone
        console.log('Search triggered');
      }}
    >
      {children}
    </AppShell>
  );
}
