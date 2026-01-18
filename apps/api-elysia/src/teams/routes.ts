import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';
import { randomBytes } from 'crypto';

const CreateTeamSchema = t.Object({
  name: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  managerId: t.Optional(t.String()),
});

const UpdateTeamSchema = t.Partial(CreateTeamSchema);

const InviteUserSchema = t.Object({
  email: t.String({ format: 'email' }),
  name: t.String({ minLength: 1 }),
  roleId: t.Optional(t.String()),
});

export const teamRoutes = new Elysia({ prefix: '/teams' })
  .use(authPlugin)

  // Organization settings (GET /organization)
  .get('/organization', async ({ user }) => {
    return db.organization.findUnique({
      where: { id: user.organizationId },
    });
  })

  // Update organization (PATCH /organization)
  .patch('/organization', async ({ user, body }) => {
    return db.organization.update({
      where: { id: user.organizationId },
      data: body as any,
    });
  })

  // List teams
  .get('/', async ({ user }) => {
    return db.team.findMany({
      where: { organizationId: user.organizationId },
      include: {
        manager: { select: { id: true, name: true, avatarUrl: true } },
        _count: { select: { members: true } },
      },
      orderBy: { name: 'asc' },
    });
  })

  // Get team by ID
  .get('/:id', async ({ user, params, set }) => {
    const team = await db.team.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: {
        manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
        members: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            avatarUrl: true,
            teamId: true,
            createdAt: true,
            customRole: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!team) {
      set.status = 404;
      throw new Error('Team not found');
    }

    // Transform members to expected format: { id, userId, user, joinedAt }
    const transformedMembers = (team.members || []).map((member) => ({
      id: `${team.id}-${member.id}`,
      userId: member.id,
      user: {
        id: member.id,
        name: member.name,
        email: member.email,
        avatarUrl: member.avatarUrl,
        role: member.role,
        customRole: member.customRole,
      },
      joinedAt: member.createdAt,
    }));

    return {
      ...team,
      members: transformedMembers,
    };
  })

  // Create team
  .post('/', async ({ user, body }) => {
    const team = await db.team.create({
      data: {
        ...body,
        organizationId: user.organizationId,
      },
      include: {
        manager: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return team;
  }, { body: CreateTeamSchema })

  // Update team
  .patch('/:id', async ({ user, params, body, set }) => {
    const existing = await db.team.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Team not found');
    }

    const team = await db.team.update({
      where: { id: params.id },
      data: body,
      include: {
        manager: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return team;
  }, { body: UpdateTeamSchema })

  // Delete team
  .delete('/:id', async ({ user, params, set }) => {
    const existing = await db.team.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Team not found');
    }

    await db.team.delete({ where: { id: params.id } });

    return { message: 'Team deleted successfully' };
  })

  // Add member to team
  .post('/:id/members', async ({ user, params, body, set }) => {
    const { userId } = body as { userId: string };

    const team = await db.team.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!team) {
      set.status = 404;
      throw new Error('Team not found');
    }

    await db.user.update({
      where: { id: userId },
      data: { teamId: params.id },
    });

    return { message: 'Member added to team' };
  }, { body: t.Object({ userId: t.String() }) })

  // Remove member from team
  .delete('/:id/members/:userId', async ({ user, params, set }) => {
    const team = await db.team.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!team) {
      set.status = 404;
      throw new Error('Team not found');
    }

    await db.user.update({
      where: { id: params.userId },
      data: { teamId: null },
    });

    return { message: 'Member removed from team' };
  })

  // List users in organization
  .get('/users', async ({ user }) => {
    return db.user.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        teamId: true,
        customRole: { select: { id: true, name: true } },
        team: { select: { id: true, name: true } },
        isOwner: true,
        createdAt: true,
      },
      orderBy: { name: 'asc' },
    });
  })

  // Invite user
  .post('/users', async ({ user, body }) => {
    const { email, name, roleId } = body;

    // Check if user already exists
    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Check org user limit
    const org = await db.organization.findUnique({
      where: { id: user.organizationId },
      include: { _count: { select: { users: true } } },
    });

    if (org && org._count.users >= org.userLimit) {
      throw new Error('Organization user limit reached');
    }

    // Create invitation
    const token = randomBytes(32).toString('hex');
    const invitation = await db.invitation.create({
      data: {
        email,
        name,
        token,
        organizationId: user.organizationId,
        invitedById: user.id,
        roleId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    return invitation;
  }, { body: InviteUserSchema })

  // Update user role
  .patch('/users/:id/role', async ({ user, params, body, set }) => {
    const { roleId } = body as { roleId: string };

    const targetUser = await db.user.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!targetUser) {
      set.status = 404;
      throw new Error('User not found');
    }

    const updatedUser = await db.user.update({
      where: { id: params.id },
      data: { customRoleId: roleId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        customRole: { select: { id: true, name: true } },
      },
    });

    return updatedUser;
  }, { body: t.Object({ roleId: t.String() }) })

  // Delete user
  .delete('/users/:id', async ({ user, params, set }) => {
    const targetUser = await db.user.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!targetUser) {
      set.status = 404;
      throw new Error('User not found');
    }

    if (targetUser.isOwner) {
      throw new Error('Cannot delete organization owner');
    }

    await db.user.update({
      where: { id: params.id },
      data: { deletedAt: new Date() },
    });

    return { message: 'User deleted successfully' };
  })

  // List invitations
  .get('/invitations', async ({ user }) => {
    return db.invitation.findMany({
      where: { organizationId: user.organizationId, acceptedAt: null },
      include: {
        invitedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  })

  // Delete invitation
  .delete('/invitations/:id', async ({ user, params, set }) => {
    const invitation = await db.invitation.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!invitation) {
      set.status = 404;
      throw new Error('Invitation not found');
    }

    await db.invitation.delete({ where: { id: params.id } });

    return { message: 'Invitation deleted successfully' };
  });
