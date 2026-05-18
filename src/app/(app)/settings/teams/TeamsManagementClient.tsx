'use client';

import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Mail,
  Settings,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Copy,
  User,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
  useCreateTeam,
  useUpdateTeam,
  useDeleteTeam,
  useAddTeamMember,
  useRemoveTeamMember,
  useUpdateUserRole,
  useDeleteUser,
  useInviteUser,
  useDeleteInvitation,
  useTeam,
} from '@/hooks/convex/useTeams';
import { Id } from '@/convex/_generated/dataModel';

interface Team {
  id: string;
  name: string;
  description: string | null;
  managerId: string | null;
  manager: {
    id: string;
    name: string;
    email?: string;
    avatarUrl: string | null;
  } | null;
  _count: {
    members: number;
  };
  createdAt: string;
}

interface OrgUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'ADMIN' | 'MANAGER' | 'REP';
  customRoleId: string | null;
  customRole: { id: string; name: string } | null;
  isOwner: boolean;
  team: { id: string; name: string } | null;
}

interface Invitation {
  id: string;
  email: string;
  role: 'MANAGER' | 'REP';
  customRoleId: string | null;
  customRole: { id: string; name: string } | null;
  teamId: string | null;
  team: { id: string; name: string } | null;
  token: string;
  expiresAt: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'CANCELLED';
  createdAt: string;
  invitedBy: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  } | null;
}

interface Role {
  id: string;
  name: string;
  isDefault: boolean;
}

interface TeamsManagementClientProps {
  initialTeams: Team[];
  initialUsers: OrgUser[];
  initialInvitations: Invitation[];
  initialRoles: Role[];
  canManageTeam: boolean;
}

type Tab = 'teams' | 'users' | 'invitations';

export function TeamsManagementClient({
  initialTeams,
  initialUsers,
  initialInvitations,
  initialRoles,
  canManageTeam,
}: TeamsManagementClientProps) {
  const [teams, setTeams] = useState(Array.isArray(initialTeams) ? initialTeams : []);
  const [users, setUsers] = useState(Array.isArray(initialUsers) ? initialUsers : []);
  const [invitations, setInvitations] = useState(Array.isArray(initialInvitations) ? initialInvitations : []);
  const [roles] = useState(Array.isArray(initialRoles) ? initialRoles : []);
  const [activeTab, setActiveTab] = useState<Tab>('teams');
  const [isLoading, setIsLoading] = useState(false);

  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<(Team & { members: any[] }) | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  const [teamForm, setTeamForm] = useState({ name: '', description: '', managerId: '' });
  const [inviteForm, setInviteForm] = useState({ email: '', name: '', customRoleId: '', teamId: '' });
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [createdInvitation, setCreatedInvitation] = useState<Invitation | null>(null);

  const createTeam = useCreateTeam();
  const updateTeam = useUpdateTeam();
  const deleteTeam = useDeleteTeam();
  const addTeamMember = useAddTeamMember();
  const removeTeamMember = useRemoveTeamMember();
  const updateUserRole = useUpdateUserRole();
  const deleteUser = useDeleteUser();
  const inviteUser = useInviteUser();
  const deleteInvitation = useDeleteInvitation();

  const { team: fetchedTeam } = useTeam(selectedTeamId as Id<'teams'> | null);

  const managers = users.filter((u) => u.customRole?.name === 'Manager' || u.customRole?.name === 'Admin' || u.role === 'ADMIN' || u.role === 'MANAGER');
  const defaultRole = roles.find((r) => r.isDefault);

  const openTeamModal = (team?: Team) => {
    if (team) {
      setEditingTeam(team);
      setTeamForm({ name: team.name, description: team.description || '', managerId: team.managerId || '' });
    } else {
      setEditingTeam(null);
      setTeamForm({ name: '', description: '', managerId: '' });
    }
    setError(null);
    setShowTeamModal(true);
  };

  const openMembersModal = (team: Team) => {
    setSelectedTeamId(team.id);
    setSelectedTeam({ ...team, members: [] });
    setShowMembersModal(true);
  };

  React.useEffect(() => {
    if (fetchedTeam && showMembersModal) {
      setSelectedTeam({
        id: fetchedTeam._id,
        name: fetchedTeam.name,
        description: null,
        managerId: fetchedTeam.managerId,
        manager: fetchedTeam.manager ? { ...fetchedTeam.manager, id: fetchedTeam.manager.id as string, avatarUrl: fetchedTeam.manager.avatarUrl ?? null } : null,
        _count: { members: fetchedTeam.members?.length ?? 0 },
        createdAt: new Date(fetchedTeam.createdAt).toISOString(),
        members: fetchedTeam.members ?? [],
      });
    }
  }, [fetchedTeam, showMembersModal]);

  const handleSaveTeam = async () => {
    if (!teamForm.name.trim()) {
      setError('Team name is required');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      if (editingTeam) {
        await updateTeam(editingTeam.id as Id<'teams'>, {
          name: teamForm.name,
          description: teamForm.description || undefined,
          managerId: teamForm.managerId ? teamForm.managerId as Id<'users'> : undefined,
        });
        setTeams((prev) =>
          prev.map((t) =>
            t.id === editingTeam.id
              ? { ...t, name: teamForm.name, description: teamForm.description, managerId: teamForm.managerId || null }
              : t
          )
        );
      } else {
        const teamId = await createTeam({
          name: teamForm.name,
          description: teamForm.description || undefined,
          managerId: teamForm.managerId ? teamForm.managerId as Id<'users'> : undefined,
        });
        const newTeam: Team = {
          id: teamId,
          name: teamForm.name,
          description: teamForm.description || null,
          managerId: teamForm.managerId || null,
          manager: null,
          _count: { members: 0 },
          createdAt: new Date().toISOString(),
        };
        setTeams((prev) => [...prev, newTeam]);
      }
      setShowTeamModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save team');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTeam = async (team: Team) => {
    if (!confirm(`Are you sure you want to delete "${team.name}"? This cannot be undone.`)) return;

    setIsLoading(true);
    try {
      await deleteTeam(team.id as Id<'teams'>);
      setTeams((prev) => prev.filter((t) => t.id !== team.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete team');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddMember = async (userId: string) => {
    if (!selectedTeam) return;
    setIsLoading(true);
    try {
      await addTeamMember(selectedTeam.id as Id<'teams'>, userId as Id<'users'>);
      const user = users.find((u) => u.id === userId);
      if (user) {
        setSelectedTeam((prev) =>
          prev
            ? {
                ...prev,
                members: [...prev.members, { id: `${prev.id}-${userId}`, userId, user, joinedAt: new Date().toISOString() }],
              }
            : null
        );
        setTeams((prev) =>
          prev.map((t) => (t.id === selectedTeam.id ? { ...t, _count: { members: (t._count?.members ?? 0) + 1 } } : t))
        );
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!selectedTeam) return;
    setIsLoading(true);
    try {
      await removeTeamMember(selectedTeam.id as Id<'teams'>, userId as Id<'users'>);
      setSelectedTeam((prev) => (prev ? { ...prev, members: prev.members.filter((m: any) => m.userId !== userId) } : null));
      setTeams((prev) =>
        prev.map((t) => (t.id === selectedTeam.id ? { ...t, _count: { members: Math.max(0, (t._count?.members ?? 0) - 1) } } : t))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to remove member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateRole = async (userId: string, customRoleId: string) => {
    setIsLoading(true);
    try {
      await updateUserRole(userId as Id<'users'>, { customRoleId: customRoleId as Id<'roles'> });
      const newRole = roles.find((r) => r.id === customRoleId);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, customRoleId, customRole: newRole || null } : u)));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update role');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveUser = async (user: OrgUser) => {
    if (!confirm(`Are you sure you want to remove ${user.name} from your organization?`)) return;
    setIsLoading(true);
    try {
      await deleteUser(user.id as Id<'users'>);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to remove user');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendInvite = async () => {
    if (!inviteForm.email.trim()) {
      setError('Email is required');
      return;
    }
    if (!inviteForm.name.trim()) {
      setError('Name is required');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await inviteUser({
        email: inviteForm.email,
        name: inviteForm.name,
        customRoleId: inviteForm.customRoleId ? inviteForm.customRoleId as Id<'roles'> : undefined,
        teamId: inviteForm.teamId ? inviteForm.teamId as Id<'teams'> : undefined,
      });
      const newInvitation: Invitation = {
        id: result.invitationId,
        email: inviteForm.email,
        role: 'REP',
        customRoleId: inviteForm.customRoleId || null,
        customRole: roles.find((r) => r.id === inviteForm.customRoleId) || null,
        teamId: inviteForm.teamId || null,
        team: teams.find((t) => t.id === inviteForm.teamId) ? { id: inviteForm.teamId, name: teams.find((t) => t.id === inviteForm.teamId)!.name } : null,
        token: result.token,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        invitedBy: null,
      };
      setInvitations((prev) => [...prev, newInvitation]);
      setCreatedInvitation(newInvitation);
      setInviteForm({ email: '', name: '', customRoleId: '', teamId: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invitation');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelInvite = async (invitation: Invitation) => {
    if (!confirm('Cancel this invitation?')) return;
    setIsLoading(true);
    try {
      await deleteInvitation(invitation.id as Id<'invitations'>);
      setInvitations((prev) => prev.filter((i) => i.id !== invitation.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to cancel invitation');
    } finally {
      setIsLoading(false);
    }
  };

  const copyInviteLink = (invitation: Invitation) => {
    const link = `${window.location.origin}/invite/${invitation.token}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(invitation.id);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const getInviteUrl = (invitation: Invitation) => {
    return `${window.location.origin}/invite/${invitation.token}`;
  };

  const closeInviteModal = () => {
    setShowInviteModal(false);
    setCreatedInvitation(null);
    setInviteForm({ email: '', name: '', customRoleId: '', teamId: '' });
    setError(null);
  };

  const tabs = [
    { id: 'teams' as Tab, label: 'Teams', icon: Users, count: teams.length },
    { id: 'users' as Tab, label: 'Users', icon: User, count: users.length },
    { id: 'invitations' as Tab, label: 'Invitations', icon: Mail, count: invitations.filter((i) => i.status === 'PENDING').length },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pl-16 lg:pl-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
                <Settings className="w-6 h-6 text-orange-500 flex-shrink-0" />
                <span className="truncate">Team Management</span>
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Manage your teams, users, and invitations
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-sm font-medium rounded-lg flex items-center gap-2 transition-colors ${
                  activeTab === tab.id
                    ? 'bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-xs rounded-full ${
                      activeTab === tab.id
                        ? 'bg-orange-200 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300'
                        : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        {/* Teams Tab */}
        {activeTab === 'teams' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Teams</h2>
              {canManageTeam && (
                <button
                  onClick={() => openTeamModal()}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Create Team
                </button>
              )}
            </div>

            {teams.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center">
                <Users className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
                <p className="text-zinc-600 dark:text-zinc-400">No teams created yet</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {teams.map((team) => (
                  <div
                    key={team.id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-orange-100 dark:bg-orange-950/30 rounded-lg flex items-center justify-center">
                          <Users className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{team.name}</h3>
                          <p className="text-sm text-zinc-500">
                            {team._count?.members ?? 0} member{(team._count?.members ?? 0) !== 1 ? 's' : ''}
                            {team.manager && (
                              <span>
                                {' '}
                                &middot; Managed by <span className="text-zinc-700 dark:text-zinc-300">{team.manager.name}</span>
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openMembersModal(team)}
                          className="px-3 py-1.5 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                        >
                          View Members
                        </button>
                        {canManageTeam && (
                          <>
                            <button
                              onClick={() => openTeamModal(team)}
                              className="p-2 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteTeam(team)}
                              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {team.description && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{team.description}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Organization Users</h2>
              <button
                onClick={() => {
                  setInviteForm({ email: '', name: '', customRoleId: '', teamId: '' });
                  setError(null);
                  setShowInviteModal(true);
                }}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Invite User
              </button>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-100 dark:border-zinc-800">
                    <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase">User</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase">Role</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase">Team</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-zinc-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {users.map((user) => {
                    return (
                      <tr key={user.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                              {user.avatarUrl ? (
                                <img src={user.avatarUrl} alt="" className="w-8 h-8 rounded-full" />
                              ) : (
                                <User className="w-4 h-4 text-zinc-400" />
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                                {user.name}
                                {user.isOwner && (
                                  <span className="ml-2 px-1.5 py-0.5 text-xs font-medium rounded bg-yellow-100 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400">
                                    Owner
                                  </span>
                                )}
                              </p>
                              <p className="text-sm text-zinc-500">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {canManageTeam && !user.isOwner ? (
                            <select
                              value={user.customRoleId || ''}
                              onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                              className="px-2 py-1 text-xs font-medium rounded-full border-0 cursor-pointer bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                            >
                              {roles.map((role) => (
                                <option key={role.id} value={role.id}>
                                  {role.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                              {user.customRole?.name || 'No role'}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-sm text-zinc-600 dark:text-zinc-400">{user.team?.name || '—'}</span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {canManageTeam && !user.isOwner && (
                            <button
                              onClick={() => handleRemoveUser(user)}
                              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Invitations Tab */}
        {activeTab === 'invitations' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Pending Invitations</h2>
              <button
                onClick={() => {
                  setInviteForm({ email: '', name: '', customRoleId: '', teamId: '' });
                  setError(null);
                  setShowInviteModal(true);
                }}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium flex items-center gap-2"
              >
                <Mail className="w-4 h-4" />
                Send Invitation
              </button>
            </div>

            {invitations.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center">
                <Mail className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
                <p className="text-zinc-600 dark:text-zinc-400">No pending invitations</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-100 dark:border-zinc-800">
                      <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase">Email</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase">Role</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase">Team</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase">Status</th>
                      <th className="text-right px-5 py-3 text-xs font-medium text-zinc-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {invitations.map((inv) => {
                      const isPending = inv.status === 'PENDING';
                      return (
                        <tr key={inv.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                          <td className="px-5 py-4">
                            <p className="font-medium text-zinc-900 dark:text-zinc-100">{inv.email}</p>
                            <p className="text-xs text-zinc-500">
                              Sent {formatDistanceToNow(new Date(inv.createdAt), { addSuffix: true })}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                              {inv.customRole?.name || 'No role'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="text-sm text-zinc-600 dark:text-zinc-400">{inv.team?.name || '—'}</span>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${
                                isPending
                                  ? 'bg-yellow-100 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400'
                                  : inv.status === 'ACCEPTED'
                                  ? 'bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400'
                                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            {isPending && (
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => copyInviteLink(inv)}
                                  className="p-2 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                                  title="Copy invite link"
                                >
                                  {copiedLink === inv.id ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                </button>
                                <button
                                  onClick={() => handleCancelInvite(inv)}
                                  className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg"
                                  title="Cancel invitation"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Team Modal */}
      {showTeamModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl w-full max-w-md">
            <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                {editingTeam ? 'Edit Team' : 'Create Team'}
              </h3>
              <button onClick={() => setShowTeamModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-sm rounded-lg">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Team Name</label>
                <input
                  type="text"
                  value={teamForm.name}
                  onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                  placeholder="e.g., Sales Team"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Description</label>
                <textarea
                  value={teamForm.description}
                  onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                  rows={3}
                  placeholder="Optional description..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Team Manager</label>
                <select
                  value={teamForm.managerId}
                  onChange={(e) => setTeamForm({ ...teamForm, managerId: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                >
                  <option value="">No manager assigned</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
              <button
                onClick={() => setShowTeamModal(false)}
                className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTeam}
                disabled={isLoading}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium disabled:opacity-50"
              >
                {isLoading ? 'Saving...' : editingTeam ? 'Save Changes' : 'Create Team'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl w-full max-w-md">
            <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                {createdInvitation ? 'Invitation Sent' : 'Invite User'}
              </h3>
              <button onClick={closeInviteModal} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {createdInvitation ? (
              <>
                <div className="p-5 space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                      <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-green-700 dark:text-green-300">Invitation sent!</p>
                      <p className="text-xs text-green-600 dark:text-green-400">
                        An email has been sent to {createdInvitation.email}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Invite Link
                    </label>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      If the email wasn&apos;t delivered, you can share this link directly:
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={getInviteUrl(createdInvitation)}
                        className="flex-1 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-600 dark:text-zinc-400 font-mono text-xs"
                      />
                      <button
                        onClick={() => copyInviteLink(createdInvitation)}
                        className="px-3 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                      >
                        {copiedLink === createdInvitation.id ? (
                          <>
                            <Check className="w-4 h-4 text-green-500" />
                            <span className="text-green-600 dark:text-green-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg p-3">
                    <p className="font-medium mb-1">Invitation details:</p>
                    <ul className="space-y-1">
                      <li>Email: {createdInvitation.email}</li>
                      <li>Role: {createdInvitation.customRole?.name || 'Default'}</li>
                      {createdInvitation.team && <li>Team: {createdInvitation.team.name}</li>}
                      <li>Expires: {new Date(createdInvitation.expiresAt).toLocaleDateString()}</li>
                    </ul>
                  </div>
                </div>
                <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
                  <button
                    onClick={() => setCreatedInvitation(null)}
                    className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                  >
                    Send Another
                  </button>
                  <button
                    onClick={closeInviteModal}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium"
                  >
                    Done
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-5 space-y-4">
                  {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-sm rounded-lg">
                      {error}
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Name</label>
                    <input
                      type="text"
                      value={inviteForm.name}
                      onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Email Address</label>
                    <input
                      type="email"
                      value={inviteForm.email}
                      onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                      placeholder="colleague@company.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Role</label>
                    <select
                      value={inviteForm.customRoleId}
                      onChange={(e) => setInviteForm({ ...inviteForm, customRoleId: e.target.value })}
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                    >
                      <option value="">Select a role</option>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Assign to Team (Optional)
                    </label>
                    <select
                      value={inviteForm.teamId}
                      onChange={(e) => setInviteForm({ ...inviteForm, teamId: e.target.value })}
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                    >
                      <option value="">No team</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
                  <button
                    onClick={closeInviteModal}
                    className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSendInvite}
                    disabled={isLoading}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    {isLoading ? 'Sending...' : 'Send Invitation'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Members Modal */}
      {showMembersModal && selectedTeam && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl w-full max-w-lg max-h-[80vh] flex flex-col">
            <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{selectedTeam.name} - Members</h3>
              <button onClick={() => setShowMembersModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <div className="space-y-3">
                {(selectedTeam.members?.length ?? 0) === 0 ? (
                  <p className="text-center text-zinc-500 py-6">No members in this team</p>
                ) : (
                  (selectedTeam.members ?? []).map((member: any) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center">
                          {member.user.avatarUrl ? (
                            <img src={member.user.avatarUrl} alt="" className="w-8 h-8 rounded-full" />
                          ) : (
                            <User className="w-4 h-4 text-zinc-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-zinc-900 dark:text-zinc-100">{member.user.name}</p>
                          <p className="text-xs text-zinc-500">{member.user.email}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveMember(member.userId)}
                        className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Add member section */}
              <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <h4 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">Add Member</h4>
                <div className="space-y-2">
                  {users
                    .filter(
                      (u) =>
                        u.role === 'REP' && !(selectedTeam.members ?? []).some((m: any) => m.userId === u.id)
                    )
                    .map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center">
                            {user.avatarUrl ? (
                              <img src={user.avatarUrl} alt="" className="w-8 h-8 rounded-full" />
                            ) : (
                              <User className="w-4 h-4 text-zinc-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-zinc-900 dark:text-zinc-100">{user.name}</p>
                            <p className="text-xs text-zinc-500">{user.email}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleAddMember(user.id)}
                          className="px-3 py-1.5 text-xs font-medium text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  {users.filter(
                    (u) => u.role === 'REP' && !(selectedTeam.members ?? []).some((m: any) => m.userId === u.id)
                  ).length === 0 && (
                    <p className="text-sm text-zinc-500 text-center py-4">
                      No available users to add
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
