'use server';

import { api } from '@/lib/api-client';
import { revalidatePath } from 'next/cache';

export interface RolePermission {
  id: string;
  roleId: string;
  permission: string;
  scope: string;
}

export interface Role {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  permissions: RolePermission[];
  _count: {
    users: number;
  };
}

export interface PermissionsConfig {
  scopedPermissions: string[];
  adminPermissions: string[];
  scopes: string[];
}

export interface CreateRoleData {
  name: string;
  description?: string;
  isDefault?: boolean;
  permissions: { permission: string; scope: string }[];
}

export interface UpdateRoleData {
  name?: string;
  description?: string;
  isDefault?: boolean;
  permissions?: { permission: string; scope: string }[];
}

export async function getRoles(): Promise<Role[]> {
  const response = await api.get<{ data: Role[] } | Role[]>('/roles');
  return Array.isArray(response) ? response : (response?.data ?? []);
}

export async function getRole(id: string): Promise<Role> {
  return api.get<Role>(`/roles/${id}`);
}

export async function getPermissionsConfig(): Promise<PermissionsConfig> {
  return api.get<PermissionsConfig>('/roles/permissions');
}

export async function createRole(
  data: CreateRoleData
): Promise<{ success: boolean; role?: Role; error?: string }> {
  try {
    const role = await api.post<Role>('/roles', data);
    revalidatePath('/settings/roles');
    return { success: true, role };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to create role' };
  }
}

export async function updateRole(
  id: string,
  data: UpdateRoleData
): Promise<{ success: boolean; role?: Role; error?: string }> {
  try {
    const role = await api.patch<Role>(`/roles/${id}`, data);
    revalidatePath('/settings/roles');
    return { success: true, role };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to update role' };
  }
}

export async function deleteRole(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/roles/${id}`);
    revalidatePath('/settings/roles');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to delete role' };
  }
}
