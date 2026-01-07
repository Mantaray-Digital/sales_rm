import { TeamsManagementClient } from './TeamsManagementClient';
import { getTeams, getOrgUsers, getInvitations, getRoles } from './actions';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { Settings } from 'lucide-react';

export default async function TeamsManagementPage() {
  const session = await auth();
  const userRole = (session?.user?.role || 'REP') as 'ADMIN' | 'MANAGER' | 'REP';

  // Only ADMIN and MANAGER can access this page
  if (userRole !== 'ADMIN' && userRole !== 'MANAGER') {
    redirect('/');
  }

  try {
    const [teams, users, invitations, roles] = await Promise.all([
      getTeams(),
      getOrgUsers(),
      getInvitations(),
      getRoles(),
    ]);

    return (
      <TeamsManagementClient
        initialTeams={teams}
        initialUsers={users}
        initialInvitations={invitations}
        initialRoles={roles}
        userRole={userRole}
      />
    );
  } catch (error) {
    console.error('Failed to load teams data:', error);
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md mx-auto px-6 py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <Settings className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Failed to Load Teams
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            {error instanceof Error ? error.message : 'An error occurred'}
          </p>
        </div>
      </div>
    );
  }
}
