'use client';

import { useQuery, useMutation, useConvexAuth } from 'convex/react';
import { makeFunctionReference } from 'convex/server';
import type { Id } from '@/convex/_generated/dataModel';

// `api.teams.*` resolution through Convex's FilterApi triggers TS2589 against
// our 60-table schema. Use direct function references with explicit shapes,
// mirroring the workaround in useAuth.ts.

type UserRole = 'ADMIN' | 'MANAGER' | 'REP';

export interface TeamDoc {
  _id: Id<'teams'>;
  _creationTime: number;
  organizationId: Id<'organizations'>;
  name: string;
  description?: string;
  managerId: Id<'users'>;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

interface ManagerLite {
  id: Id<'users'>;
  name: string;
  avatarUrl?: string;
  email?: string;
}

export interface TeamListItem extends TeamDoc {
  manager: ManagerLite | null;
  _count: { members: number };
}

interface TeamMember {
  id: string;
  userId: Id<'users'>;
  user: {
    id: Id<'users'>;
    name: string;
    email: string;
    avatarUrl?: string;
    role: UserRole;
    customRole: { id: Id<'roles'>; name: string } | null;
  };
  joinedAt: number;
}

export interface TeamDetail extends TeamDoc {
  manager: ManagerLite | null;
  members: TeamMember[];
}

export interface OrgUserListItem {
  id: Id<'users'>;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  teamId?: Id<'teams'>;
  customRole: { id: Id<'roles'>; name: string } | null;
  team: { id: Id<'teams'>; name: string } | null;
  isOwner?: boolean;
  createdAt: number;
}

interface InvitationDoc {
  _id: Id<'invitations'>;
  _creationTime: number;
  organizationId: Id<'organizations'>;
  email: string;
  role: UserRole;
  customRoleId?: Id<'roles'>;
  teamId?: Id<'teams'>;
  token: string;
  status: string;
  invitedById: Id<'users'>;
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface InvitationListItem extends InvitationDoc {
  invitedBy: { id: Id<'users'>; name: string } | null;
}

export interface OrganizationDoc {
  _id: Id<'organizations'>;
  _creationTime: number;
  name: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  plan?: string;
  status: string;
  userLimit?: number;
  logoUrl?: string;
  billingEmail?: string;
  isLocked?: boolean;
  createdAt: number;
  updatedAt?: number;
}

type CreateTeamArgs = {
  name: string;
  description?: string;
  managerId?: Id<'users'>;
} & Record<string, unknown>;

type UpdateTeamArgs = {
  id: Id<'teams'>;
  name?: string;
  description?: string;
  managerId?: Id<'users'>;
};

type InviteUserArgs = {
  email: string;
  name: string;
  role?: UserRole;
  customRoleId?: Id<'roles'>;
  teamId?: Id<'teams'>;
} & Record<string, unknown>;

type UpdateUserRoleArgs = {
  userId: Id<'users'>;
  role?: UserRole;
  customRoleId?: Id<'roles'>;
} & Record<string, unknown>;

type UpdateOrgArgs = {
  name?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  logoUrl?: string;
} & Record<string, unknown>;

const listRef = makeFunctionReference<'query', Record<string, never>, TeamListItem[]>(
  'teams/queries:list'
);
const getByIdRef = makeFunctionReference<'query', { id: Id<'teams'> }, TeamDetail>(
  'teams/queries:getById'
);
const getUsersRef = makeFunctionReference<'query', Record<string, never>, OrgUserListItem[]>(
  'teams/queries:getUsers'
);
const getInvitationsRef = makeFunctionReference<
  'query',
  Record<string, never>,
  InvitationListItem[]
>('teams/queries:getInvitations');
const getOrganizationRef = makeFunctionReference<
  'query',
  Record<string, never>,
  OrganizationDoc | null
>('teams/queries:getOrganization');

const createTeamRef = makeFunctionReference<'mutation', CreateTeamArgs, Id<'teams'>>(
  'teams/mutations:create'
);
const updateTeamRef = makeFunctionReference<'mutation', UpdateTeamArgs, Id<'teams'>>(
  'teams/mutations:update'
);
const removeTeamRef = makeFunctionReference<
  'mutation',
  { id: Id<'teams'> },
  { success: boolean }
>('teams/mutations:remove');
const addMemberRef = makeFunctionReference<
  'mutation',
  { teamId: Id<'teams'>; userId: Id<'users'> },
  { success: boolean }
>('teams/mutations:addMember');
const removeMemberRef = makeFunctionReference<
  'mutation',
  { teamId: Id<'teams'>; userId: Id<'users'> },
  { success: boolean }
>('teams/mutations:removeMember');
const inviteUserRef = makeFunctionReference<
  'mutation',
  InviteUserArgs,
  { invitationId: Id<'invitations'>; token: string }
>('teams/mutations:inviteUser');
const updateUserRoleRef = makeFunctionReference<
  'mutation',
  UpdateUserRoleArgs,
  { success: boolean }
>('teams/mutations:updateUserRole');
const deleteUserRef = makeFunctionReference<
  'mutation',
  { userId: Id<'users'> },
  { success: boolean }
>('teams/mutations:deleteUser');
const deleteInvitationRef = makeFunctionReference<
  'mutation',
  { invitationId: Id<'invitations'> },
  { success: boolean }
>('teams/mutations:deleteInvitation');
const updateOrganizationRef = makeFunctionReference<
  'mutation',
  UpdateOrgArgs,
  { success: boolean }
>('teams/mutations:updateOrganization');

export function useTeams() {
  const { isAuthenticated } = useConvexAuth();

  const teams = useQuery(listRef, isAuthenticated ? {} : 'skip');

  return {
    teams: teams ?? [],
    isLoading: teams === undefined,
  };
}

export function useTeam(id: Id<'teams'> | null) {
  const { isAuthenticated } = useConvexAuth();

  const team = useQuery(getByIdRef, isAuthenticated && id ? { id } : 'skip');

  return {
    team: team ?? null,
    isLoading: team === undefined,
  };
}

export function useOrgUsers() {
  const { isAuthenticated } = useConvexAuth();

  const users = useQuery(getUsersRef, isAuthenticated ? {} : 'skip');

  return {
    users: users ?? [],
    isLoading: users === undefined,
  };
}

export function useInvitations() {
  const { isAuthenticated } = useConvexAuth();

  const invitations = useQuery(getInvitationsRef, isAuthenticated ? {} : 'skip');

  return {
    invitations: invitations ?? [],
    isLoading: invitations === undefined,
  };
}

export function useOrganization() {
  const { isAuthenticated } = useConvexAuth();

  const organization = useQuery(getOrganizationRef, isAuthenticated ? {} : 'skip');

  return {
    organization: organization ?? null,
    isLoading: organization === undefined,
  };
}

export function useCreateTeam() {
  const { isAuthenticated } = useConvexAuth();
  const createTeamMutation = useMutation(createTeamRef);

  return async (data: { name: string; description?: string; managerId?: Id<'users'> }) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return createTeamMutation({ ...data });
  };
}

export function useUpdateTeam() {
  const { isAuthenticated } = useConvexAuth();
  const updateTeamMutation = useMutation(updateTeamRef);

  return async (
    id: Id<'teams'>,
    data: { name?: string; description?: string; managerId?: Id<'users'> }
  ) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return updateTeamMutation({ id, ...data });
  };
}

export function useDeleteTeam() {
  const { isAuthenticated } = useConvexAuth();
  const deleteTeamMutation = useMutation(removeTeamRef);

  return async (id: Id<'teams'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return deleteTeamMutation({ id });
  };
}

export function useAddTeamMember() {
  const { isAuthenticated } = useConvexAuth();
  const addMemberMutation = useMutation(addMemberRef);

  return async (teamId: Id<'teams'>, userId: Id<'users'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return addMemberMutation({ teamId, userId });
  };
}

export function useRemoveTeamMember() {
  const { isAuthenticated } = useConvexAuth();
  const removeMemberMutation = useMutation(removeMemberRef);

  return async (teamId: Id<'teams'>, userId: Id<'users'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return removeMemberMutation({ teamId, userId });
  };
}

export function useInviteUser() {
  const { isAuthenticated } = useConvexAuth();
  const inviteUserMutation = useMutation(inviteUserRef);

  return async (data: {
    email: string;
    name: string;
    role?: UserRole;
    customRoleId?: Id<'roles'>;
    teamId?: Id<'teams'>;
  }) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return inviteUserMutation({ ...data });
  };
}

export function useUpdateUserRole() {
  const { isAuthenticated } = useConvexAuth();
  const updateUserRoleMutation = useMutation(updateUserRoleRef);

  return async (
    userId: Id<'users'>,
    data: { role?: UserRole; customRoleId?: Id<'roles'> }
  ) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return updateUserRoleMutation({ userId, ...data });
  };
}

export function useDeleteUser() {
  const { isAuthenticated } = useConvexAuth();
  const deleteUserMutation = useMutation(deleteUserRef);

  return async (userId: Id<'users'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return deleteUserMutation({ userId });
  };
}

export function useDeleteInvitation() {
  const { isAuthenticated } = useConvexAuth();
  const deleteInvitationMutation = useMutation(deleteInvitationRef);

  return async (invitationId: Id<'invitations'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return deleteInvitationMutation({ invitationId });
  };
}

export function useUpdateOrganization() {
  const { isAuthenticated } = useConvexAuth();
  const updateOrgMutation = useMutation(updateOrganizationRef);

  return async (data: {
    name?: string;
    timezone?: string;
    currency?: string;
    dateFormat?: string;
    logoUrl?: string;
  }) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return updateOrgMutation({ ...data });
  };
}
