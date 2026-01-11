import { Elysia, t } from 'elysia';
import { db } from '../db';
import { jwtPlugin, authPlugin } from './plugin';
import { DEFAULT_ROLES, type Scope } from '../types/permissions';
import { DEFAULT_DEAL_STAGES } from '../deal-stages/routes';

const RegisterSchema = t.Object({
  email: t.String(),
  password: t.String(),
  name: t.String(),
  organizationName: t.Optional(t.String()),
});

const LoginSchema = t.Object({
  email: t.String(),
  password: t.String(),
});

const RefreshSchema = t.Object({
  refreshToken: t.String(),
});

async function generateTokens(
  jwt: any,
  jwtRefresh: any,
  userId: string,
  organizationId: string,
  role: string,
  customRoleId?: string | null,
  isOwner?: boolean,
) {
  const payload = {
    sub: userId,
    organizationId,
    role,
    customRoleId,
    isOwner,
  };

  const accessToken = await jwt.sign(payload);
  const refreshToken = await jwtRefresh.sign(payload);

  return {
    accessToken,
    refreshToken,
    expiresIn: process.env.JWT_EXPIRATION || '15m',
  };
}

export const authRoutes = new Elysia({ prefix: '/auth' })
  .use(jwtPlugin)

  .post('/register', async ({ body, jwt, jwtRefresh, set }) => {
    const { email, password, name, organizationName } = body;

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      set.status = 409;
      throw new Error('User with this email already exists');
    }

    // Hash password
    const passwordHash = await Bun.password.hash(password, {
      algorithm: 'bcrypt',
      cost: 12,
    });

    // Create organization
    const organization = await db.organization.create({
      data: {
        name: organizationName || `${name}'s Organization`,
        timezone: 'UTC',
        currency: 'USD',
        plan: 'FREE',
        status: 'ACTIVE',
        userLimit: 5,
      },
    });

    // Create default roles
    const adminRoleData = DEFAULT_ROLES.ADMIN;
    const adminRole = await db.role.create({
      data: {
        organizationId: organization.id,
        name: adminRoleData.name,
        description: adminRoleData.description,
        isDefault: false,
        permissions: {
          create: adminRoleData.permissions.map((p) => ({
            permission: p.permission,
            scope: p.scope,
          })),
        },
      },
    });

    // Create Manager and Rep roles
    for (const [key, roleData] of Object.entries(DEFAULT_ROLES)) {
      if (key === 'ADMIN') continue;
      await db.role.create({
        data: {
          organizationId: organization.id,
          name: roleData.name,
          description: roleData.description,
          isDefault: key === 'REP',
          permissions: {
            create: roleData.permissions.map((p) => ({
              permission: p.permission,
              scope: p.scope as Scope,
            })),
          },
        },
      });
    }

    // Create default deal stages
    await db.dealStage.createMany({
      data: DEFAULT_DEAL_STAGES.map((stage) => ({
        ...stage,
        organizationId: organization.id,
      })),
    });

    // Create user
    const user = await db.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: 'ADMIN',
        organizationId: organization.id,
        customRoleId: adminRole.id,
        isOwner: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        organizationId: true,
        teamId: true,
        avatarUrl: true,
        customRoleId: true,
        isOwner: true,
        createdAt: true,
      },
    });

    // Generate tokens
    const tokens = await generateTokens(
      jwt,
      jwtRefresh,
      user.id,
      user.organizationId,
      user.role,
      user.customRoleId,
      user.isOwner,
    );

    set.status = 201;
    return { user, ...tokens };
  }, { body: RegisterSchema })

  .post('/login', async ({ body, jwt, jwtRefresh, set }) => {
    const { email, password } = body;

    // Find user
    const user = await db.user.findFirst({
      where: { email, deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        organizationId: true,
        teamId: true,
        avatarUrl: true,
        passwordHash: true,
        customRoleId: true,
        isOwner: true,
        createdAt: true,
      },
    });

    if (!user) {
      set.status = 401;
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await Bun.password.verify(password, user.passwordHash || '');

    if (!isPasswordValid) {
      set.status = 401;
      throw new Error('Invalid credentials');
    }

    // Remove passwordHash from response
    const { passwordHash, ...userWithoutPassword } = user;

    // Generate tokens
    const tokens = await generateTokens(
      jwt,
      jwtRefresh,
      user.id,
      user.organizationId,
      user.role,
      user.customRoleId,
      user.isOwner,
    );

    return { user: userWithoutPassword, ...tokens };
  }, { body: LoginSchema })

  .post('/refresh', async ({ body, jwt, jwtRefresh, set }) => {
    const { refreshToken } = body;

    try {
      const payload = await jwtRefresh.verify(refreshToken);

      if (!payload) {
        set.status = 401;
        throw new Error('Invalid refresh token');
      }

      const user = await db.user.findFirst({
        where: { id: payload.sub as string, deletedAt: null },
        select: {
          id: true,
          email: true,
          name: true,
          organizationId: true,
          teamId: true,
          role: true,
          avatarUrl: true,
          customRoleId: true,
          isOwner: true,
        },
      });

      if (!user) {
        set.status = 401;
        throw new Error('Invalid refresh token');
      }

      const tokens = await generateTokens(
        jwt,
        jwtRefresh,
        user.id,
        user.organizationId,
        user.role,
        user.customRoleId,
        user.isOwner,
      );

      return { ...tokens, user };
    } catch {
      set.status = 401;
      throw new Error('Invalid refresh token');
    }
  }, { body: RefreshSchema });

// Authenticated routes
export const authMeRoutes = new Elysia({ prefix: '/auth' })
  .use(authPlugin)
  .get('/me', (ctx: any) => {
    const { user } = ctx;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
      teamId: user.teamId,
      avatarUrl: user.avatarUrl,
      customRoleId: user.customRoleId,
      isOwner: user.isOwner,
      organization: user.organization,
      permissions: user.customRole?.permissions || [],
    };
  });
