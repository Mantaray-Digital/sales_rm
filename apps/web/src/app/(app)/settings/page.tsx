import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Building2,
  Users,
  Workflow,
  ShieldCheck,
  Settings,
  ChevronRight,
  Shield,
} from 'lucide-react';

const settingsLinks = [
  {
    href: '/settings/organization',
    icon: Building2,
    title: 'Organization',
    description: 'Company name, timezone, currency, and regional settings',
    adminOnly: true,
  },
  {
    href: '/settings/teams',
    icon: Users,
    title: 'Team Management',
    description: 'Manage teams, users, and send invitations',
    adminOnly: true,
  },
  {
    href: '/settings/roles',
    icon: Shield,
    title: 'Roles & Permissions',
    description: 'Create custom roles with granular permissions',
    adminOnly: true,
  },
  {
    href: '/settings/automation/playbooks',
    icon: Workflow,
    title: 'Automation',
    description: 'Playbooks, task templates, and trigger rules',
    adminOnly: true,
  },
  {
    href: '/settings/approval-rules',
    icon: ShieldCheck,
    title: 'Approval Rules',
    description: 'Configure approval workflows for deals and activities',
    adminOnly: true,
  },
];

export default async function SettingsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/signin');
  }

  const userRole = (session.user as any).role || 'REP';
  const isAdmin = userRole === 'ADMIN';

  const visibleLinks = settingsLinks.filter((link) => !link.adminOnly || isAdmin);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-3xl mx-auto px-6 py-6">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
            <Settings className="w-6 h-6 text-orange-500" />
            Settings
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Manage your organization and preferences
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-6 py-6">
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
      </div>
    </div>
  );
}
