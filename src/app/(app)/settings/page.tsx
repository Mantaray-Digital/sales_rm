'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { usePermissions } from '@/hooks/convex/usePermissions';
import Link from 'next/link';
import {
  Building2,
  Users,
  Workflow,
  ShieldCheck,
  Settings,
  ChevronRight,
  Shield,
  CreditCard,
} from 'lucide-react';

const settingsLinks = [
  {
    href: '/settings/organization',
    icon: Building2,
    title: 'Organization',
    description: 'Company name, timezone, currency, and regional settings',
    permission: 'settings.organization',
  },
  {
    href: '/settings/billing',
    icon: CreditCard,
    title: 'Billing & Subscription',
    description: 'Manage your subscription, view usage, and update billing',
    permission: 'settings.organization',
  },
  {
    href: '/settings/teams',
    icon: Users,
    title: 'Team Management',
    description: 'Manage teams, users, and send invitations',
    permission: 'team.manage',
  },
  {
    href: '/settings/roles',
    icon: Shield,
    title: 'Roles & Permissions',
    description: 'Create custom roles with granular permissions',
    permission: 'roles.manage',
  },
  {
    href: '/settings/automation/playbooks',
    icon: Workflow,
    title: 'Automation',
    description: 'Playbooks, task templates, and trigger rules',
    permission: 'settings.automation',
  },
  {
    href: '/settings/approval-rules',
    icon: ShieldCheck,
    title: 'Approval Rules',
    description: 'Configure approval workflows for deals and activities',
    permission: 'settings.approvals',
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user, can, isLoading } = usePermissions();

  useEffect(() => {
    if (user === null) {
      router.push('/signin');
    }
  }, [user, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (user === null) {
    return null;
  }

  const visibleLinks = settingsLinks.filter((link) => can(link.permission as any));

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pl-16 lg:pl-6">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
            <Settings className="w-6 h-6 text-orange-500 flex-shrink-0" />
            <span className="truncate">Settings</span>
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Manage your organization and preferences
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-6">
        {visibleLinks.length === 0 ? (
          <div className="text-center py-12 text-zinc-500">
            You don&apos;t have access to any settings.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center justify-between p-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-orange-300 dark:hover:border-orange-800 transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-orange-100 dark:bg-orange-950/30 rounded-lg flex items-center justify-center">
                    <link.icon className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-orange-600 dark:group-hover:text-orange-400">
                      {link.title}
                    </h3>
                    <p className="text-sm text-zinc-500">{link.description}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-zinc-400 group-hover:text-orange-500" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
