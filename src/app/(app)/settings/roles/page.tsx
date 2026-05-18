'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { usePermissions, SCOPED_PERMISSIONS, ADMIN_PERMISSIONS } from '@/hooks/convex/usePermissions';
import { useRoles } from '@/hooks/convex/useRoles';
import { RolesManagementClient, type RoleView, type PermissionsConfig } from './RolesManagementClient';
import { Shield } from 'lucide-react';

const PERMISSIONS_CONFIG: PermissionsConfig = {
  scopedPermissions: [...SCOPED_PERMISSIONS],
  adminPermissions: [...ADMIN_PERMISSIONS],
  scopes: ['own', 'team', 'all'],
};

export default function RolesManagementPage() {
  const router = useRouter();
  const { user, canManageRoles, isLoading: permissionsLoading } = usePermissions();
  const { roles, isLoading: rolesLoading } = useRoles();

  const hasAccess = canManageRoles();
  const isLoading = permissionsLoading || rolesLoading;

  useEffect(() => {
    if (permissionsLoading) return;
    if (user === null) {
      router.push('/signin');
    } else if (user && !hasAccess) {
      router.push('/');
    }
  }, [user, hasAccess, router, permissionsLoading]);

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

  const transformedRoles: RoleView[] = roles.map((role) => ({
    id: role._id,
    name: role.name,
    description: role.description ?? null,
    isDefault: role.isDefault,
    permissions: role.permissions.map((p) => ({
      id: p._id,
      roleId: p.roleId,
      permission: p.permission,
      scope: p.scope,
    })),
    _count: role._count,
  }));

  if (transformedRoles.length === 0 && !roles) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md mx-auto px-6 py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <Shield className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Failed to Load Roles
          </h2>
        </div>
      </div>
    );
  }

  return (
    <RolesManagementClient
      initialRoles={transformedRoles}
      permissionsConfig={PERMISSIONS_CONFIG}
    />
  );
}
