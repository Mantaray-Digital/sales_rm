'use client';

import { AppShell, type NavigationItem, type User } from './AppShell';
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  Activity,
  BarChart3,
  Settings,
  ClipboardCheck,
  UsersRound,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';

interface AppShellWrapperProps {
  user: User;
  children: React.ReactNode;
  pendingApprovalsCount?: number;
}

export function AppShellWrapper({ user, children, pendingApprovalsCount = 0 }: AppShellWrapperProps) {
  const router = useRouter();
  const pathname = usePathname();

  const isManagerOrAdmin = user.role === 'Admin' || user.role === 'Manager';

  const navigationItems: NavigationItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
      isActive: pathname === '/dashboard',
    },
    {
      label: 'Contacts',
      href: '/contacts',
      icon: <Users className="w-5 h-5" />,
      badge: 0,
      isActive: pathname.startsWith('/contacts'),
    },
    {
      label: 'Pipeline',
      href: '/pipeline',
      icon: <TrendingUp className="w-5 h-5" />,
      badge: 0,
      isActive: pathname.startsWith('/pipeline'),
    },
    {
      label: 'Activities',
      href: '/activities',
      icon: <Activity className="w-5 h-5" />,
      badge: 0,
      isActive: pathname.startsWith('/activities'),
    },
    {
      label: 'Analytics',
      href: '/analytics',
      icon: <BarChart3 className="w-5 h-5" />,
      isActive: pathname.startsWith('/analytics'),
    },
    // Manager/Admin only items
    ...(isManagerOrAdmin
      ? [
          {
            label: 'Team Activity',
            href: '/team-activity',
            icon: <UsersRound className="w-5 h-5" />,
            isActive: pathname.startsWith('/team-activity'),
          },
          {
            label: 'Approvals',
            href: '/pending-approvals',
            icon: <ClipboardCheck className="w-5 h-5" />,
            badge: pendingApprovalsCount,
            isActive: pathname.startsWith('/pending-approvals'),
          },
          {
            label: 'Settings',
            href: '/settings',
            icon: <Settings className="w-5 h-5" />,
            isActive: pathname.startsWith('/settings'),
          },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await signOut({ redirectTo: '/signin' });
  };

  const handleSearch = () => {
    // Command palette - Coming in later milestone
    console.log('Search triggered');
  };

  const handleNavigate = (href: string) => {
    router.push(href);
  };

  return (
    <AppShell
      navigationItems={navigationItems}
      user={user}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
      onSearch={handleSearch}
    >
      {children}
    </AppShell>
  );
}
