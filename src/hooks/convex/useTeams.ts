'use client';

import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useSessionId } from './useAuth';
import { Id } from '../../../convex/_generated/dataModel';

export function useTeams() {
  const sessionId = useSessionId();

  const teams = useQuery(
    api.teams.queries.list,
    sessionId ? { sessionId } : 'skip'
  );

  return {
    teams: teams ?? [],
    isLoading: teams === undefined,
  };
}

export function useTeam(id: Id<'teams'> | null) {
  const sessionId = useSessionId();

  const team = useQuery(
    api.teams.queries.getById,
    sessionId && id ? { sessionId, id } : 'skip'
  );

  return {
    team: team ?? null,
    isLoading: team === undefined,
  };
}

export function useOrgUsers() {
  const sessionId = useSessionId();

  const users = useQuery(
    api.teams.queries.getUsers,
    sessionId ? { sessionId } : 'skip'
  );

  return {
    users: users ?? [],
    isLoading: users === undefined,
  };
}

export function useInvitations() {
  const sessionId = useSessionId();

  const invitations = useQuery(
    api.teams.queries.getInvitations,
    sessionId ? { sessionId } : 'skip'
  );

  return {
    invitations: invitations ?? [],
    isLoading: invitations === undefined,
  };
}

export function useOrganization() {
  const sessionId = useSessionId();

  const organization = useQuery(
    api.teams.queries.getOrganization,
    sessionId ? { sessionId } : 'skip'
  );

  return {
    organization: organization ?? null,
    isLoading: organization === undefined,
  };
}

export function useCreateTeam() {
  const sessionId = useSessionId();
  const createTeamMutation = useMutation(api.teams.mutations.create);

  return async (data: { name: string; description?: string; managerId?: Id<'users'> }) => {
    if (!sessionId) throw new Error('Not authenticated');
    return createTeamMutation({ sessionId, ...data });
  };
}

export function useUpdateTeam() {
  const sessionId = useSessionId();
  const updateTeamMutation = useMutation(api.teams.mutations.update);

  return async (
    id: Id<'teams'>,
    data: { name?: string; description?: string; managerId?: Id<'users'> }
  ) => {
    if (!sessionId) throw new Error('Not authenticated');
    return updateTeamMutation({ sessionId, id, ...data });
  };
}

export function useDeleteTeam() {
  const sessionId = useSessionId();
  const deleteTeamMutation = useMutation(api.teams.mutations.remove);

  return async (id: Id<'teams'>) => {
    if (!sessionId) throw new Error('Not authenticated');
    return deleteTeamMutation({ sessionId, id });
  };
}

export function useAddTeamMember() {
  const sessionId = useSessionId();
  const addMemberMutation = useMutation(api.teams.mutations.addMember);

  return async (teamId: Id<'teams'>, userId: Id<'users'>) => {
    if (!sessionId) throw new Error('Not authenticated');
    return addMemberMutation({ sessionId, teamId, userId });
  };
}

export function useRemoveTeamMember() {
  const sessionId = useSessionId();
  const removeMemberMutation = useMutation(api.teams.mutations.removeMember);

  return async (teamId: Id<'teams'>, userId: Id<'users'>) => {
    if (!sessionId) throw new Error('Not authenticated');
    return removeMemberMutation({ sessionId, teamId, userId });
  };
}

export function useInviteUser() {
  const sessionId = useSessionId();
  const inviteUserMutation = useMutation(api.teams.mutations.inviteUser);

  return async (data: {
    email: string;
    name: string;
    role?: 'ADMIN' | 'MANAGER' | 'REP';
    customRoleId?: Id<'roles'>;
    teamId?: Id<'teams'>;
  }) => {
    if (!sessionId) throw new Error('Not authenticated');
    return inviteUserMutation({ sessionId, ...data });
  };
}

export function useUpdateUserRole() {
  const sessionId = useSessionId();
  const updateUserRoleMutation = useMutation(api.teams.mutations.updateUserRole);

  return async (
    userId: Id<'users'>,
    data: { role?: 'ADMIN' | 'MANAGER' | 'REP'; customRoleId?: Id<'roles'> }
  ) => {
    if (!sessionId) throw new Error('Not authenticated');
    return updateUserRoleMutation({ sessionId, userId, ...data });
  };
}

export function useDeleteUser() {
  const sessionId = useSessionId();
  const deleteUserMutation = useMutation(api.teams.mutations.deleteUser);

  return async (userId: Id<'users'>) => {
    if (!sessionId) throw new Error('Not authenticated');
    return deleteUserMutation({ sessionId, userId });
  };
}

export function useDeleteInvitation() {
  const sessionId = useSessionId();
  const deleteInvitationMutation = useMutation(api.teams.mutations.deleteInvitation);

  return async (invitationId: Id<'invitations'>) => {
    if (!sessionId) throw new Error('Not authenticated');
    return deleteInvitationMutation({ sessionId, invitationId });
  };
}

export function useUpdateOrganization() {
  const sessionId = useSessionId();
  const updateOrgMutation = useMutation(api.teams.mutations.updateOrganization);

  return async (data: {
    name?: string;
    timezone?: string;
    currency?: string;
    dateFormat?: string;
    logoUrl?: string;
  }) => {
    if (!sessionId) throw new Error('Not authenticated');
    return updateOrgMutation({ sessionId, ...data });
  };
}

export function useRoles() {
  const sessionId = useSessionId();

  const roles = useQuery(
    api.roles.queries.list,
    sessionId ? { sessionId } : 'skip'
  );

  return {
    roles: roles ?? [],
    isLoading: roles === undefined,
  };
}
