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

export const SCOPES = ['own', 'team', 'all'] as const;

export type ScopedPermission = (typeof SCOPED_PERMISSIONS)[number];
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];
export type Permission = ScopedPermission | AdminPermission;
export type Scope = (typeof SCOPES)[number];

export const DEFAULT_ROLES = {
  ADMIN: {
    name: 'Admin',
    description: 'Full access to all features',
    permissions: [
      ...SCOPED_PERMISSIONS.map((p) => ({ permission: p, scope: 'all' as Scope })),
      ...ADMIN_PERMISSIONS.map((p) => ({ permission: p, scope: 'all' as Scope })),
    ],
  },
  MANAGER: {
    name: 'Manager',
    description: 'Team management and oversight',
    permissions: [
      ...SCOPED_PERMISSIONS.map((p) => ({ permission: p, scope: 'team' as Scope })),
      { permission: 'team.invite', scope: 'all' as Scope },
      { permission: 'settings.approvals', scope: 'all' as Scope },
    ],
  },
  REP: {
    name: 'Sales Rep',
    description: 'Standard sales representative access',
    permissions: [
      { permission: 'contacts.create', scope: 'own' as Scope },
      { permission: 'contacts.read', scope: 'own' as Scope },
      { permission: 'contacts.update', scope: 'own' as Scope },
      { permission: 'accounts.create', scope: 'own' as Scope },
      { permission: 'accounts.read', scope: 'own' as Scope },
      { permission: 'accounts.update', scope: 'own' as Scope },
      { permission: 'deals.create', scope: 'own' as Scope },
      { permission: 'deals.read', scope: 'own' as Scope },
      { permission: 'deals.update', scope: 'own' as Scope },
      { permission: 'deals.close', scope: 'own' as Scope },
      { permission: 'activities.create', scope: 'own' as Scope },
      { permission: 'activities.read', scope: 'own' as Scope },
      { permission: 'activities.update', scope: 'own' as Scope },
      { permission: 'tasks.create', scope: 'own' as Scope },
      { permission: 'tasks.read', scope: 'own' as Scope },
      { permission: 'tasks.update', scope: 'own' as Scope },
    ],
  },
};
