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
  UserPlus,
  FileText,
  CheckSquare,
} from 'lucide-react';
import { useLogout } from '@/hooks/convex/useAuth';
import { usePathname } from 'next/navigation';
import { useTaskStats } from '@/hooks/convex/useTasks';
import { TrialBanner, SubscriptionLockOverlay } from '@/components/billing';

interface AppShellWrapperProps {
  user: User;
  children: React.ReactNode;
  pendingApprovalsCount?: number;
}

export function AppShellWrapper({ user, children, pendingApprovalsCount = 0 }: AppShellWrapperProps) {
  const pathname = usePathname();
  const taskStats = useTaskStats();

  const isManagerOrAdmin = user.role === 'Admin' || user.role === 'Manager';
  const taskBadgeCount = taskStats?.badgeCount || 0;

  const navigationItems: NavigationItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
      isActive: pathname === '/dashboard',
    },
    {
      label: 'Leads',
      href: '/leads',
      icon: <UserPlus className="w-5 h-5" />,
      isActive: pathname.startsWith('/leads'),
    },
    {
      label: 'Forms',
      href: '/forms',
      icon: <FileText className="w-5 h-5" />,
      isActive: pathname.startsWith('/forms'),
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
      label: 'Tasks',
      href: '/tasks',
      icon: <CheckSquare className="w-5 h-5" />,
      badge: taskBadgeCount,
      isActive: pathname.startsWith('/tasks'),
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

  const { logout } = useLogout();

  const handleLogout = async () => {
    await logout();
    window.location.href = '/signin';
  };

  const handleSearch = () => {
    // Command palette - Coming in later milestone
    console.log('Search triggered');
  };

  return (
    <SubscriptionLockOverlay>
      <TrialBanner />
      <AppShell
        navigationItems={navigationItems}
        user={user}
        onLogout={handleLogout}
        onSearch={handleSearch}
      >
        {children}
      </AppShell>
    </SubscriptionLockOverlay>
  );
}
