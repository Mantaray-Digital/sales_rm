"use client";

import { useCurrentUser } from "./useAuth";
import { useMemo } from "react";

export const SCOPED_PERMISSIONS = [
  'contacts.create',
  'contacts.read',
  'contacts.update',
  'contacts.delete',
  'accounts.create',
  'accounts.read',
  'accounts.update',
  'accounts.delete',
  'deals.create',
  'deals.read',
  'deals.update',
  'deals.delete',
  'deals.close',
  'activities.create',
  'activities.read',
  'activities.update',
  'activities.delete',
  'tasks.create',
  'tasks.read',
  'tasks.update',
  'tasks.delete',
] as const;

export const ADMIN_PERMISSIONS = [
  'team.manage',
  'team.invite',
  'roles.manage',
  'settings.organization',
  'settings.automation',
  'settings.approvals',
  'bulk.delete',
  'bulk.reassign',
  'bulk.import',
] as const;

export type ScopedPermission = (typeof SCOPED_PERMISSIONS)[number];
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];
export type Permission = ScopedPermission | AdminPermission;
export type Scope = 'own' | 'team' | 'all';

export interface PermissionWithScope {
  permission: string;
  scope: string;
}

const SCOPE_LEVEL = { own: 1, team: 2, all: 3 } as const;

function getAllPermissions(): PermissionWithScope[] {
  return [
    ...SCOPED_PERMISSIONS.map(p => ({ permission: p, scope: 'all' as Scope })),
    ...ADMIN_PERMISSIONS.map(p => ({ permission: p, scope: 'all' as Scope })),
  ];
}

export function usePermissions() {
  const user = useCurrentUser();
  
  const permissions = useMemo(() => {
    if (!user) return [];
    if (user.isOwner) return getAllPermissions();
    if (user.customRole?.permissions) return user.customRole.permissions;
    return [];
  }, [user]);
  
  const can = useMemo(() => {
    return (permission: Permission): boolean => {
      if (!user) return false;
      if (user.isOwner) return true;
      return permissions.some(p => p.permission === permission);
    };
  }, [user, permissions]);
  
  const getScope = useMemo(() => {
    return (permission: Permission): Scope | null => {
      if (!user) return null;
      if (user.isOwner) return 'all';
      const perm = permissions.find(p => p.permission === permission);
      return perm ? (perm.scope as Scope) : null;
    };
  }, [user, permissions]);
  
  const canWithScope = useMemo(() => {
    return (permission: Permission, requiredScope: Scope): boolean => {
      if (!user) return false;
      if (user.isOwner) return true;
      
      const userScope = getScope(permission);
      if (!userScope) return false;
      
      return SCOPE_LEVEL[userScope] >= SCOPE_LEVEL[requiredScope];
    };
  }, [user, getScope]);
  
  const canManageTeam = useMemo(() => {
    return (): boolean => {
      return can('team.manage' as Permission) || can('team.invite' as Permission);
    };
  }, [can]);
  
  const canManageSettings = useMemo(() => {
    return (): boolean => can('settings.organization' as Permission);
  }, [can]);
  
  const canManageRoles = useMemo(() => {
    return (): boolean => can('roles.manage' as Permission);
  }, [can]);
  
  const canApprove = useMemo(() => {
    return (): boolean => can('settings.approvals' as Permission);
  }, [can]);
  
  const canBulkOperation = useMemo(() => {
    return (operation: 'delete' | 'reassign' | 'import'): boolean => {
      return can(`bulk.${operation}` as Permission);
    };
  }, [can]);
  
  const canAccess = useMemo(() => {
    return (
      permission: ScopedPermission,
      resourceOwnerId: string,
      resourceTeamId?: string | null
    ): boolean => {
      if (!user) return false;
      if (user.isOwner) return true;
      
      const scope = getScope(permission);
      if (!scope) return false;
      
      switch (scope) {
        case 'all':
          return true;
        case 'team':
          return (
            resourceOwnerId === user._id ||
            (resourceTeamId != null && resourceTeamId === user.teamId)
          );
        case 'own':
          return resourceOwnerId === user._id;
        default:
          return false;
      }
    };
  }, [user, getScope]);
  
  return {
    user,
    permissions,
    isLoading: user === undefined,
    isAuthenticated: user !== undefined && user !== null,
    can,
    getScope,
    canWithScope,
    canAccess,
    canManageTeam,
    canManageSettings,
    canManageRoles,
    canApprove,
    canBulkOperation,
  };
}

export function useCanViewTeamData() {
  const { permissions, user } = usePermissions();
  
  return useMemo(() => {
    if (!user) return false;
    if (user.isOwner) return true;
    return permissions.some(p => p.scope === 'team' || p.scope === 'all');
  }, [user, permissions]);
}

export function useCanViewAllData() {
  const { permissions, user } = usePermissions();
  
  return useMemo(() => {
    if (!user) return false;
    if (user.isOwner) return true;
    return permissions.some(p => p.scope === 'all');
  }, [user, permissions]);
}
