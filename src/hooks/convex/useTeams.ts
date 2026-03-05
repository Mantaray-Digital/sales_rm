'use client';

import { useQuery, useMutation, useConvexAuth } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { Id } from '../../../convex/_generated/dataModel';

export function useTeams() {
  const { isAuthenticated } = useConvexAuth();

  const teams = useQuery(
    api.teams.queries.list,
    isAuthenticated ? {} : 'skip'
  );

  return {
    teams: teams ?? [],
    isLoading: teams === undefined,
  };
}

export function useTeam(id: Id<'teams'> | null) {
  const { isAuthenticated } = useConvexAuth();

  const team = useQuery(
    api.teams.queries.getById,
    isAuthenticated && id ? { id } : 'skip'
  );

  return {
    team: team ?? null,
    isLoading: team === undefined,
  };
}

export function useOrgUsers() {
  const { isAuthenticated } = useConvexAuth();

  const users = useQuery(
    api.teams.queries.getUsers,
    isAuthenticated ? {} : 'skip'
  );

  return {
    users: users ?? [],
    isLoading: users === undefined,
  };
}

export function useInvitations() {
  const { isAuthenticated } = useConvexAuth();

  const invitations = useQuery(
    api.teams.queries.getInvitations,
    isAuthenticated ? {} : 'skip'
  );

  return {
    invitations: invitations ?? [],
    isLoading: invitations === undefined,
  };
}

export function useOrganization() {
  const { isAuthenticated } = useConvexAuth();

  const organization = useQuery(
    api.teams.queries.getOrganization,
    isAuthenticated ? {} : 'skip'
  );

  return {
    organization: organization ?? null,
    isLoading: organization === undefined,
  };
}

export function useCreateTeam() {
  const { isAuthenticated } = useConvexAuth();
  const createTeamMutation = useMutation(api.teams.mutations.create);

  return async (data: { name: string; description?: string; managerId?: Id<'users'> }) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return createTeamMutation({ ...data });
  };
}

export function useUpdateTeam() {
  const { isAuthenticated } = useConvexAuth();
  const updateTeamMutation = useMutation(api.teams.mutations.update);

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
  const deleteTeamMutation = useMutation(api.teams.mutations.remove);

  return async (id: Id<'teams'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return deleteTeamMutation({ id });
  };
}

export function useAddTeamMember() {
  const { isAuthenticated } = useConvexAuth();
  const addMemberMutation = useMutation(api.teams.mutations.addMember);

  return async (teamId: Id<'teams'>, userId: Id<'users'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return addMemberMutation({ teamId, userId });
  };
}

export function useRemoveTeamMember() {
  const { isAuthenticated } = useConvexAuth();
  const removeMemberMutation = useMutation(api.teams.mutations.removeMember);

  return async (teamId: Id<'teams'>, userId: Id<'users'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return removeMemberMutation({ teamId, userId });
  };
}

export function useInviteUser() {
  const { isAuthenticated } = useConvexAuth();
  const inviteUserMutation = useMutation(api.teams.mutations.inviteUser);

  return async (data: {
    email: string;
    name: string;
    role?: 'ADMIN' | 'MANAGER' | 'REP';
    customRoleId?: Id<'roles'>;
    teamId?: Id<'teams'>;
  }) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return inviteUserMutation({ ...data });
  };
}

export function useUpdateUserRole() {
  const { isAuthenticated } = useConvexAuth();
  const updateUserRoleMutation = useMutation(api.teams.mutations.updateUserRole);

  return async (
    userId: Id<'users'>,
    data: { role?: 'ADMIN' | 'MANAGER' | 'REP'; customRoleId?: Id<'roles'> }
  ) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return updateUserRoleMutation({ userId, ...data });
  };
}

export function useDeleteUser() {
  const { isAuthenticated } = useConvexAuth();
  const deleteUserMutation = useMutation(api.teams.mutations.deleteUser);

  return async (userId: Id<'users'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return deleteUserMutation({ userId });
  };
}

export function useDeleteInvitation() {
  const { isAuthenticated } = useConvexAuth();
  const deleteInvitationMutation = useMutation(api.teams.mutations.deleteInvitation);

  return async (invitationId: Id<'invitations'>) => {
    if (!isAuthenticated) throw new Error('Not authenticated');
    return deleteInvitationMutation({ invitationId });
  };
}

export function useUpdateOrganization() {
  const { isAuthenticated } = useConvexAuth();
  const updateOrgMutation = useMutation(api.teams.mutations.updateOrganization);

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

export function useRoles() {
  const { isAuthenticated } = useConvexAuth();

  const roles = useQuery(
    api.roles.queries.list,
    isAuthenticated ? {} : 'skip'
  );

  return {
    roles: roles ?? [],
    isLoading: roles === undefined,
  };
}
