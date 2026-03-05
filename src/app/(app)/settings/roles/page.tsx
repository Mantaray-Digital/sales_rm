'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { usePermissions } from '@/hooks/convex/usePermissions';
import { RolesManagementClient } from './RolesManagementClient';
import { getRoles, getPermissionsConfig } from './actions';
import { Shield } from 'lucide-react';

export default function RolesManagementPage() {
  const router = useRouter();
  const { user, canManageRoles, isLoading } = usePermissions();
  const [roles, setRoles] = useState<any[] | null>(null);
  const [permissionsConfig, setPermissionsConfig] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasAccess = canManageRoles();

  useEffect(() => {
    if (user === null) {
      router.push('/signin');
    } else if (user && !hasAccess) {
      router.push('/');
    }
  }, [user, hasAccess, router]);

  useEffect(() => {
    if (user && hasAccess) {
      Promise.all([getRoles(), getPermissionsConfig()])
        .then(([rolesData, configData]) => {
          setRoles(rolesData);
          setPermissionsConfig(configData);
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'An error occurred'));
    }
  }, [user, hasAccess]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (user === null || !hasAccess) {
    return null;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md mx-auto px-6 py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <Shield className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Failed to Load Roles
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">{error}</p>
        </div>
      </div>
    );
  }

  if (roles === null || permissionsConfig === null) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <RolesManagementClient
      initialRoles={roles}
      permissionsConfig={permissionsConfig}
    />
  );
}
