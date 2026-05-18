'use client';

import { useRouter } from 'next/navigation';
import { usePermissions } from '@/hooks/convex/usePermissions';
import { useTeams, useOrgUsers, useInvitations } from '@/hooks/convex/useTeams';
import { useRoles } from '@/hooks/convex/useRoles';
import { TeamsManagementClient } from './TeamsManagementClient';
import { Settings } from 'lucide-react';
import { useEffect } from 'react';

export default function TeamsManagementPage() {
  const router = useRouter();
  const { user, canManageTeam, isLoading: permissionsLoading } = usePermissions();
  const { teams, isLoading: teamsLoading } = useTeams();
  const { users, isLoading: usersLoading } = useOrgUsers();
  const { invitations, isLoading: invitationsLoading } = useInvitations();
  const { roles, isLoading: rolesLoading } = useRoles();

  const hasAccess = canManageTeam();
  const isLoading = permissionsLoading || teamsLoading || usersLoading || invitationsLoading || rolesLoading;

  useEffect(() => {
    if (!permissionsLoading) {
      if (user === null) {
        router.push('/signin');
      } else if (user && !hasAccess) {
        router.push('/');
      }
    }
  }, [user, hasAccess, router, permissionsLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (user === null || !hasAccess) {
    return null;
  }

  const transformedTeams = teams.map((team: any) => ({
    id: team._id,
    name: team.name,
    description: null,
    managerId: team.managerId,
    manager: team.manager,
    _count: team._count,
    createdAt: new Date(team.createdAt).toISOString(),
  }));

  const transformedUsers = users.map((u: any) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    avatarUrl: u.avatarUrl,
    role: u.role,
    customRoleId: u.customRole?.id ?? null,
    customRole: u.customRole,
    isOwner: u.isOwner,
    team: u.team,
  }));

  const transformedInvitations = invitations.map((inv: any) => ({
    id: inv._id,
    email: inv.email,
    role: inv.role,
    customRoleId: inv.customRoleId ?? null,
    customRole: null,
    teamId: inv.teamId ?? null,
    team: null,
    token: inv.token,
    expiresAt: new Date(inv.expiresAt).toISOString(),
    status: inv.status,
    createdAt: new Date(inv.createdAt).toISOString(),
    invitedBy: inv.invitedBy,
  }));

  const transformedRoles = roles.map((role: any) => ({
    id: role._id,
    name: role.name,
    isDefault: role.isDefault,
  }));

  return (
    <TeamsManagementClient
      initialTeams={transformedTeams}
      initialUsers={transformedUsers}
      initialInvitations={transformedInvitations}
      initialRoles={transformedRoles}
      canManageTeam={hasAccess}
    />
  );
}
