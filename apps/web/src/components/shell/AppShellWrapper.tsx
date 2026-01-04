'use client';

import { AppShell, type NavigationItem, type User } from './AppShell';
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  Activity,
  BarChart3,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';

interface AppShellWrapperProps {
  user: User;
  children: React.ReactNode;
}

export function AppShellWrapper({ user, children }: AppShellWrapperProps) {
  const router = useRouter();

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
      badge: 0,
    },
    {
      label: 'Pipeline',
      href: '/pipeline',
      icon: <TrendingUp className="w-5 h-5" />,
      badge: 0,
    },
    {
      label: 'Activities',
      href: '/activities',
      icon: <Activity className="w-5 h-5" />,
      badge: 0,
    },
    {
      label: 'Analytics',
      href: '/analytics',
      icon: <BarChart3 className="w-5 h-5" />,
    },
  ];

  const handleLogout = async () => {
    await signOut({ redirectTo: '/signin' });
  };

  const handleSearch = () => {
    // Command palette - Coming in later milestone
    console.log('Search triggered');
  };

  return (
    <AppShell
      navigationItems={navigationItems}
      user={user}
      onLogout={handleLogout}
      onSearch={handleSearch}
    >
      {children}
    </AppShell>
  );
}
