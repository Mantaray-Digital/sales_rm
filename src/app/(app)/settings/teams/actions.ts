'use server';

import { api } from '@/lib/api-client';
import { revalidatePath } from 'next/cache';

export interface Role {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface Team {
  id: string;
  name: string;
  description: string | null;
  managerId: string | null;
  manager: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  } | null;
  _count: {
    members: number;
  };
  createdAt: string;
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    role: 'ADMIN' | 'MANAGER' | 'REP';
    customRole?: Role | null;
  };
  joinedAt: string;
}

export interface OrgUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'ADMIN' | 'MANAGER' | 'REP';
  customRoleId: string | null;
  customRole: Role | null;
  isOwner: boolean;
  team: { id: string; name: string } | null;
}

export interface Invitation {
  id: string;
  email: string;
  role: 'MANAGER' | 'REP';
  customRoleId: string | null;
  customRole: Role | null;
  teamId: string | null;
  team: { id: string; name: string } | null;
  token: string;
  expiresAt: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'CANCELLED';
  createdAt: string;
  invitedBy: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

// Teams
export async function getTeams(): Promise<Team[]> {
  const response = await api.get<{ data: Team[] } | Team[]>('/teams');
  return Array.isArray(response) ? response : (response?.data ?? []);
}

export async function getTeam(id: string): Promise<Team & { members: TeamMember[] }> {
  const response = await api.get<Team & { members: TeamMember[] }>(`/teams/${id}`);
  return {
    ...response,
    members: response?.members ?? [],
  };
}

export async function createTeam(data: {
  name: string;
  description?: string;
  managerId?: string;
}): Promise<{ success: boolean; team?: Team; error?: string }> {
  try {
    const team = await api.post<Team>('/teams', data);
    revalidatePath('/settings/teams');
    return { success: true, team };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to create team' };
  }
}

export async function updateTeam(
  id: string,
  data: { name?: string; description?: string; managerId?: string }
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.patch(`/teams/${id}`, data);
    revalidatePath('/settings/teams');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to update team' };
  }
}

export async function deleteTeam(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/teams/${id}`);
    revalidatePath('/settings/teams');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to delete team' };
  }
}

// Team Members
export async function addTeamMember(
  teamId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.post(`/teams/${teamId}/members`, { userId });
    revalidatePath('/settings/teams');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to add member' };
  }
}

export async function removeTeamMember(
  teamId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/teams/${teamId}/members/${userId}`);
    revalidatePath('/settings/teams');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to remove member' };
  }
}

// Users
export async function getOrgUsers(): Promise<OrgUser[]> {
  const response = await api.get<{ data: OrgUser[] } | OrgUser[]>('/users');
  return Array.isArray(response) ? response : (response?.data ?? []);
}

export async function updateUserRole(
  userId: string,
  customRoleId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.patch(`/users/${userId}/role`, { customRoleId });
    revalidatePath('/settings/teams');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to update role' };
  }
}

export async function removeUser(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/users/${userId}`);
    revalidatePath('/settings/teams');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to remove user' };
  }
}

// Invitations
export async function getInvitations(): Promise<Invitation[]> {
  const response = await api.get<{ data: Invitation[] } | Invitation[]>('/invitations');
  return Array.isArray(response) ? response : (response?.data ?? []);
}

export async function createInvitation(data: {
  email: string;
  customRoleId?: string;
  teamId?: string;
}): Promise<{ success: boolean; invitation?: Invitation; error?: string }> {
  try {
    const invitation = await api.post<Invitation>('/invitations', data);
    revalidatePath('/settings/teams');
    return { success: true, invitation };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send invitation' };
  }
}

export async function cancelInvitation(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/invitations/${id}`);
    revalidatePath('/settings/teams');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to cancel invitation' };
  }
}

// Roles
export async function getRoles(): Promise<Role[]> {
  const response = await api.get<{ data: Role[] } | Role[]>('/roles');
  return Array.isArray(response) ? response : (response?.data ?? []);
}
