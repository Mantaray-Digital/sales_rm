'use client';

import { useQuery, useMutation, useConvexAuth } from 'convex/react';
import { makeFunctionReference } from 'convex/server';
import type { Id } from '@/convex/_generated/dataModel';

export interface RolePermissionInput {
  permission: string;
  scope: string;
}

export type CreateRoleInput = {
  name: string;
  description?: string;
  permissions?: RolePermissionInput[];
} & Record<string, unknown>;

export type UpdateRoleInput = {
  name?: string;
  description?: string;
  permissions?: RolePermissionInput[];
} & Record<string, unknown>;

interface RolePermissionDoc {
  _id: Id<'rolePermissions'>;
  roleId: Id<'roles'>;
  permission: string;
  scope: string;
}

interface RoleWithDetails {
  _id: Id<'roles'>;
  _creationTime: number;
  organizationId: Id<'organizations'>;
  name: string;
  description?: string;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
  permissions: RolePermissionDoc[];
  _count: { users: number };
}

// `api.roles.queries.list` resolved through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.
const rolesListRef = makeFunctionReference<
  'query',
  Record<string, never>,
  RoleWithDetails[]
>('roles/queries:list');

const rolesGetByIdRef = makeFunctionReference<
  'query',
  { id: Id<'roles'> },
  RoleWithDetails
>('roles/queries:getById');

const rolesCreateRef = makeFunctionReference<
  'mutation',
  CreateRoleInput,
  Id<'roles'>
>('roles/mutations:create');

const rolesUpdateRef = makeFunctionReference<
  'mutation',
  UpdateRoleInput & { id: Id<'roles'> },
  Id<'roles'>
>('roles/mutations:update');

const rolesRemoveRef = makeFunctionReference<
  'mutation',
  { id: Id<'roles'> },
  { success: boolean }
>('roles/mutations:remove');

export function useRoles() {
  const { isAuthenticated } = useConvexAuth();
  const roles = useQuery(rolesListRef, isAuthenticated ? {} : 'skip');

  return {
    roles: roles ?? [],
    isLoading: roles === undefined,
  };
}

export function useRole(id: Id<'roles'> | null) {
  const { isAuthenticated } = useConvexAuth();
  const role = useQuery(rolesGetByIdRef, isAuthenticated && id ? { id } : 'skip');

  return {
    role: role ?? null,
    isLoading: role === undefined,
  };
}

export function useCreateRole() {
  const { isAuthenticated } = useConvexAuth();
  const createRoleMutation = useMutation(rolesCreateRef);

  return async (data: CreateRoleInput) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return createRoleMutation(data);
  };
}

export function useUpdateRole() {
  const { isAuthenticated } = useConvexAuth();
  const updateRoleMutation = useMutation(rolesUpdateRef);

  return async (id: Id<'roles'>, data: UpdateRoleInput) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return updateRoleMutation({ id, ...data });
  };
}

export function useDeleteRole() {
  const { isAuthenticated } = useConvexAuth();
  const deleteRoleMutation = useMutation(rolesRemoveRef);

  return async (id: Id<'roles'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return deleteRoleMutation({ id });
  };
}
