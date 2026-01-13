import { RolesManagementClient } from './RolesManagementClient';
import { getRoles, getPermissionsConfig } from './actions';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { Shield } from 'lucide-react';

// Force dynamic rendering since we use headers() for auth
export const dynamic = 'force-dynamic';

export default async function RolesManagementPage() {
  const session = await auth();
  const userRole = (session?.user?.role || 'REP') as 'ADMIN' | 'MANAGER' | 'REP';

  // Only ADMIN can access this page
  if (userRole !== 'ADMIN') {
    redirect('/');
  }

  try {
    const [roles, permissionsConfig] = await Promise.all([
      getRoles(),
      getPermissionsConfig(),
    ]);

    return (
      <RolesManagementClient
        initialRoles={roles}
        permissionsConfig={permissionsConfig}
      />
    );
  } catch (error) {
    console.error('Failed to load roles data:', error);
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md mx-auto px-6 py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <Shield className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Failed to Load Roles
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            {error instanceof Error ? error.message : 'An error occurred'}
          </p>
        </div>
      </div>
    );
  }
}
