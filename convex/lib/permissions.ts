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
      { permission: 'team.invite' as Permission, scope: 'all' as Scope },
      { permission: 'settings.approvals' as Permission, scope: 'all' as Scope },
    ],
  },
  REP: {
    name: 'Sales Rep',
    description: 'Standard sales representative access',
    permissions: [
      { permission: 'contacts.create' as Permission, scope: 'own' as Scope },
      { permission: 'contacts.read' as Permission, scope: 'own' as Scope },
      { permission: 'contacts.update' as Permission, scope: 'own' as Scope },
      { permission: 'accounts.create' as Permission, scope: 'own' as Scope },
      { permission: 'accounts.read' as Permission, scope: 'own' as Scope },
      { permission: 'accounts.update' as Permission, scope: 'own' as Scope },
      { permission: 'deals.create' as Permission, scope: 'own' as Scope },
      { permission: 'deals.read' as Permission, scope: 'own' as Scope },
      { permission: 'deals.update' as Permission, scope: 'own' as Scope },
      { permission: 'deals.close' as Permission, scope: 'own' as Scope },
      { permission: 'activities.create' as Permission, scope: 'own' as Scope },
      { permission: 'activities.read' as Permission, scope: 'own' as Scope },
      { permission: 'activities.update' as Permission, scope: 'own' as Scope },
      { permission: 'tasks.create' as Permission, scope: 'own' as Scope },
      { permission: 'tasks.read' as Permission, scope: 'own' as Scope },
      { permission: 'tasks.update' as Permission, scope: 'own' as Scope },
    ],
  },
};

export const DEFAULT_DEAL_STAGES = [
  { name: 'Lead', probability: 10, color: '#6366f1', order: 0, isDefault: true },
  { name: 'Qualified', probability: 25, color: '#8b5cf6', order: 1, isDefault: false },
  { name: 'Proposal', probability: 50, color: '#a855f7', order: 2, isDefault: false },
  { name: 'Negotiation', probability: 75, color: '#d946ef', order: 3, isDefault: false },
  { name: 'Closed', probability: 100, color: '#22c55e', order: 4, isDefault: false },
];

export const DEFAULT_LEAD_STAGES = [
  { name: 'New', description: 'Fresh leads that need initial contact', order: 0, color: '#6b7280', isDefault: true, isConvertible: false },
  { name: 'Contacted', description: 'Leads that have been reached out to', order: 1, color: '#3b82f6', isDefault: false, isConvertible: false },
  { name: 'Qualified', description: 'Leads that meet qualification criteria', order: 2, color: '#8b5cf6', isDefault: false, isConvertible: false },
  { name: 'Nurturing', description: 'Leads in nurturing sequences', order: 3, color: '#f59e0b', isDefault: false, isConvertible: false },
  { name: 'Opportunity', description: 'Ready to convert to deal', order: 4, color: '#10b981', isDefault: false, isConvertible: true },
  { name: 'Lost', description: 'Leads that did not convert', order: 5, color: '#ef4444', isDefault: false, isConvertible: false },
];
