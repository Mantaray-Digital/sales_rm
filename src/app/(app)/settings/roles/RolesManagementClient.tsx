'use client';

import { useState } from 'react';
import {
  Shield,
  Plus,
  Pencil,
  Trash2,
  X,
  Users,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useCreateRole, useUpdateRole, useDeleteRole } from '@/hooks/convex/useRoles';
import type { Id } from '@/convex/_generated/dataModel';

export interface RolePermissionView {
  id: string;
  roleId: string;
  permission: string;
  scope: string;
}

export interface RoleView {
  id: Id<'roles'>;
  name: string;
  description: string | null;
  isDefault: boolean;
  permissions: RolePermissionView[];
  _count: { users: number };
}

export interface PermissionsConfig {
  scopedPermissions: string[];
  adminPermissions: string[];
  scopes: string[];
}

interface RolesManagementClientProps {
  initialRoles: RoleView[];
  permissionsConfig: PermissionsConfig;
}

const PERMISSION_GROUPS: Record<string, { label: string; permissions: string[] }> = {
  contacts: {
    label: 'Contacts',
    permissions: ['contacts.create', 'contacts.read', 'contacts.update', 'contacts.delete'],
  },
  accounts: {
    label: 'Accounts',
    permissions: ['accounts.create', 'accounts.read', 'accounts.update', 'accounts.delete'],
  },
  deals: {
    label: 'Deals',
    permissions: ['deals.create', 'deals.read', 'deals.update', 'deals.delete', 'deals.close'],
  },
  activities: {
    label: 'Activities',
    permissions: ['activities.create', 'activities.read', 'activities.update', 'activities.delete'],
  },
  tasks: {
    label: 'Tasks',
    permissions: ['tasks.create', 'tasks.read', 'tasks.update', 'tasks.delete'],
  },
  admin: {
    label: 'Administration',
    permissions: [
      'team.manage',
      'team.invite',
      'roles.manage',
      'settings.organization',
      'settings.automation',
      'settings.approvals',
      'bulk.delete',
      'bulk.reassign',
      'bulk.import',
    ],
  },
};

const PERMISSION_LABELS: Record<string, string> = {
  'contacts.create': 'Create Contacts',
  'contacts.read': 'View Contacts',
  'contacts.update': 'Edit Contacts',
  'contacts.delete': 'Delete Contacts',
  'accounts.create': 'Create Accounts',
  'accounts.read': 'View Accounts',
  'accounts.update': 'Edit Accounts',
  'accounts.delete': 'Delete Accounts',
  'deals.create': 'Create Deals',
  'deals.read': 'View Deals',
  'deals.update': 'Edit Deals',
  'deals.delete': 'Delete Deals',
  'deals.close': 'Close Deals',
  'activities.create': 'Log Activities',
  'activities.read': 'View Activities',
  'activities.update': 'Edit Activities',
  'activities.delete': 'Delete Activities',
  'tasks.create': 'Create Tasks',
  'tasks.read': 'View Tasks',
  'tasks.update': 'Edit Tasks',
  'tasks.delete': 'Delete Tasks',
  'team.manage': 'Manage Team',
  'team.invite': 'Invite Users',
  'roles.manage': 'Manage Roles',
  'settings.organization': 'Organization Settings',
  'settings.automation': 'Automation Settings',
  'settings.approvals': 'Approval Settings',
  'bulk.delete': 'Bulk Delete',
  'bulk.reassign': 'Bulk Reassign',
  'bulk.import': 'Bulk Import',
};

const SCOPE_LABELS: Record<string, { label: string; description: string }> = {
  own: { label: 'Own', description: 'Only their own records' },
  team: { label: 'Team', description: 'Records of their team members' },
  all: { label: 'All', description: 'All records in the organization' },
};

type PermissionMap = Record<string, string>;

export function RolesManagementClient({
  initialRoles,
  permissionsConfig,
}: RolesManagementClientProps) {
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();

  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState<PermissionMap>({});
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['contacts', 'admin']);

  const roles = initialRoles;
  const isScopedPermission = (p: string) => permissionsConfig.scopedPermissions.includes(p);

  const openModal = (role?: RoleView) => {
    if (role) {
      setEditingRole(role);
      setName(role.name);
      setDescription(role.description || '');
      const permMap: PermissionMap = {};
      role.permissions.forEach((p) => {
        permMap[p.permission] = p.scope;
      });
      setPermissions(permMap);
    } else {
      setEditingRole(null);
      setName('');
      setDescription('');
      setPermissions({});
    }
    setError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingRole(null);
  };

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) =>
      prev.includes(groupKey) ? prev.filter((g) => g !== groupKey) : [...prev, groupKey]
    );
  };

  const setPermissionScope = (permission: string, scope: string | null) => {
    setPermissions((prev) => {
      const updated = { ...prev };
      if (scope === null) {
        delete updated[permission];
      } else {
        updated[permission] = scope;
      }
      return updated;
    });
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Role name is required');
      return;
    }

    setIsLoading(true);
    setError(null);

    const permissionsList = Object.entries(permissions).map(([permission, scope]) => ({
      permission,
      scope,
    }));

    try {
      if (editingRole) {
        await updateRole(editingRole.id, {
          name,
          description: description || undefined,
          permissions: permissionsList,
        });
      } else {
        await createRole({
          name,
          description: description || undefined,
          permissions: permissionsList,
        });
      }
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save role');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (role: RoleView) => {
    const userCount = role._count?.users ?? 0;
    if (userCount > 0) {
      alert(
        `Cannot delete role "${role.name}" because it has ${userCount} users assigned. Reassign users first.`
      );
      return;
    }
    if (!confirm(`Are you sure you want to delete "${role.name}"? This cannot be undone.`)) return;

    setIsLoading(true);
    try {
      await deleteRole(role.id);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete role');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pl-16 lg:pl-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
                <Shield className="w-6 h-6 text-orange-500 flex-shrink-0" />
                <span className="truncate">Roles &amp; Permissions</span>
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Configure custom roles with granular permissions
              </p>
            </div>
            <button
              onClick={() => openModal()}
              className="self-start px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              Create Role
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-6">
        {roles.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center">
            <Shield className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
            <p className="text-zinc-600 dark:text-zinc-400">No roles created yet</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {roles.map((role) => (
              <div
                key={role.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-orange-100 dark:bg-orange-950/30 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Shield className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{role.name}</h3>
                        {role.isDefault && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-full">
                            Default
                          </span>
                        )}
                      </div>
                      {role.description && (
                        <p className="text-sm text-zinc-500 mt-0.5">{role.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-zinc-500">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {role._count?.users ?? 0} user{(role._count?.users ?? 0) !== 1 ? 's' : ''}
                        </span>
                        <span>
                          {role.permissions?.length ?? 0} permission
                          {(role.permissions?.length ?? 0) !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openModal(role)}
                      disabled={role.isDefault}
                      title={role.isDefault ? 'Default roles cannot be edited' : 'Edit role'}
                      className="p-2 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(role)}
                      disabled={role.isDefault || (role._count?.users ?? 0) > 0}
                      className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      title={
                        role.isDefault
                          ? 'Default roles cannot be deleted'
                          : (role._count?.users ?? 0) > 0
                            ? 'Cannot delete role with assigned users'
                            : 'Delete role'
                      }
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {role.permissions.slice(0, 8).map((p) => (
                    <span
                      key={p.id}
                      className="px-2 py-0.5 text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded"
                    >
                      {PERMISSION_LABELS[p.permission] || p.permission}
                      {isScopedPermission(p.permission) && (
                        <span className="ml-1 text-zinc-400">({p.scope})</span>
                      )}
                    </span>
                  ))}
                  {role.permissions.length > 8 && (
                    <span className="px-2 py-0.5 text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-500 rounded">
                      +{role.permissions.length - 8} more
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                {editingRole ? 'Edit Role' : 'Create Role'}
              </h3>
              <button onClick={closeModal} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-sm rounded-lg">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Role Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                    placeholder="e.g., Senior Sales Rep"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                    rows={2}
                    placeholder="Optional description..."
                  />
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">
                  Permissions
                </h4>
                <div className="space-y-2">
                  {Object.entries(PERMISSION_GROUPS).map(([groupKey, group]) => (
                    <div
                      key={groupKey}
                      className="border border-zinc-200 dark:border-zinc-700 rounded-lg overflow-hidden"
                    >
                      <button
                        onClick={() => toggleGroup(groupKey)}
                        className="w-full px-4 py-3 flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <span className="font-medium text-sm text-zinc-700 dark:text-zinc-300">
                          {group.label}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-zinc-500">
                            {group.permissions.filter((p) => permissions[p]).length}/{group.permissions.length}
                          </span>
                          {expandedGroups.includes(groupKey) ? (
                            <ChevronDown className="w-4 h-4 text-zinc-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-zinc-400" />
                          )}
                        </div>
                      </button>

                      {expandedGroups.includes(groupKey) && (
                        <div className="p-3 space-y-2">
                          {group.permissions.map((permission) => {
                            const isScoped = isScopedPermission(permission);
                            const currentScope = permissions[permission];
                            const isEnabled = !!currentScope;

                            return (
                              <div
                                key={permission}
                                className="flex items-center justify-between py-2 px-2 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 rounded"
                              >
                                <label className="flex items-center gap-2 text-sm flex-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isEnabled}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setPermissionScope(permission, isScoped ? 'own' : 'all');
                                      } else {
                                        setPermissionScope(permission, null);
                                      }
                                    }}
                                    className="rounded border-zinc-300"
                                  />
                                  <span className="text-zinc-700 dark:text-zinc-300">
                                    {PERMISSION_LABELS[permission] || permission}
                                  </span>
                                </label>

                                {isScoped && isEnabled && (
                                  <select
                                    value={currentScope}
                                    onChange={(e) => setPermissionScope(permission, e.target.value)}
                                    className="px-2 py-1 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded"
                                  >
                                    {permissionsConfig.scopes.map((scope) => (
                                      <option key={scope} value={scope}>
                                        {SCOPE_LABELS[scope]?.label || scope}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
              <button
                onClick={closeModal}
                className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isLoading}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium disabled:opacity-50"
              >
                {isLoading ? 'Saving...' : editingRole ? 'Save Changes' : 'Create Role'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
