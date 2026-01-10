import { Elysia } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { db } from '../db';

interface JwtPayload {
  sub: string;
  organizationId: string;
  role: string;
  customRoleId?: string | null;
  isOwner?: boolean;
}

export const jwtPlugin = new Elysia({ name: 'jwt' })
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'default-secret',
  }))
  .use(jwt({
    name: 'jwtRefresh',
    secret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
  }));

export const authPlugin = new Elysia({ name: 'auth' })
  .use(jwtPlugin)
  .derive(async ({ jwt, headers, set }) => {
    const authHeader = headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      set.status = 401;
      throw new Error('Unauthorized');
    }

    const token = authHeader.slice(7);
    const payload = await jwt.verify(token) as JwtPayload | false;

    if (!payload) {
      set.status = 401;
      throw new Error('Invalid token');
    }

    const user = await db.user.findFirst({
      where: {
        id: payload.sub,
        deletedAt: null,
      },
      include: {
        organization: true,
        customRole: {
          include: {
            permissions: true,
          },
        },
        team: true,
      },
    });

    if (!user) {
      set.status = 401;
      throw new Error('User not found');
    }

    return { user };
  });

export const optionalAuthPlugin = new Elysia({ name: 'optionalAuth' })
  .use(jwtPlugin)
  .derive(async ({ jwt, headers }) => {
    const authHeader = headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      return { user: null };
    }

    const token = authHeader.slice(7);
    const payload = await jwt.verify(token) as JwtPayload | false;

    if (!payload) {
      return { user: null };
    }

    const user = await db.user.findFirst({
      where: {
        id: payload.sub,
        deletedAt: null,
      },
      include: {
        organization: true,
        customRole: {
          include: {
            permissions: true,
          },
        },
        team: true,
      },
    });

    return { user };
  });
