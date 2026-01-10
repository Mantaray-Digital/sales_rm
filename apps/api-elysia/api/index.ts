import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { jwt } from '@elysiajs/jwt';

import { db } from '../src/db';
import { healthRoutes } from '../src/health/routes';
import { authRoutes } from '../src/auth/routes';

interface JwtPayload {
  sub: string;
  organizationId: string;
  role: string;
  customRoleId?: string | null;
  isOwner?: boolean;
}

const app = new Elysia()
  .use(cors({
    origin: '*',
    credentials: true,
  }))
  .use(swagger({
    path: '/api/docs',
    documentation: {
      info: {
        title: 'SalesRM API',
        version: '1.0.0',
        description: 'SalesRM CRM API - Powered by Elysia & Bun',
      },
    },
  }))
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'default-secret',
  }))
  .use(jwt({
    name: 'jwtRefresh',
    secret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
  }))
  .onError(({ code, error, set }) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[${code}]`, message);

    if (code === 'VALIDATION') {
      set.status = 400;
      return { error: 'Validation error', message };
    }

    if (message === 'Unauthorized' || message === 'Invalid token') {
      set.status = 401;
      return { error: 'Unauthorized', message };
    }

    if (message.includes('not found')) {
      set.status = 404;
      return { error: 'Not found', message };
    }

    return { error: 'Internal server error', message };
  })
  .group('/api/v1', (app) =>
    app
      .use(healthRoutes)
      .use(authRoutes)
  )
  // Protected routes group with auth derive
  .group('/api/v1', (app) =>
    app
      .derive(async ({ jwt, headers, set }): Promise<{ user: any }> => {
        const authHeader = headers.authorization;

        if (!authHeader?.startsWith('Bearer ')) {
          set.status = 401;
          throw new Error('Unauthorized');
        }

        const token = authHeader.slice(7);
        const payload = await (jwt as any).verify(token) as JwtPayload | false;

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
      })
      .get('/auth/me', ({ user }: any) => ({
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
      }))
      .get('/contacts', async ({ user, query }: any) => {
        const { page = 1, limit = 20 } = query;
        const where: any = { organizationId: user.organizationId };

        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const [data, total] = await Promise.all([
          db.contact.findMany({
            where,
            include: {
              account: { select: { id: true, name: true } },
              tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
              owner: { select: { id: true, name: true, avatarUrl: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { createdAt: 'desc' },
          }),
          db.contact.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit) } };
      })
      .get('/deals', async ({ user, query }: any) => {
        const { page = 1, limit = 20 } = query;
        const where: any = { organizationId: user.organizationId };

        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const [data, total] = await Promise.all([
          db.deal.findMany({
            where,
            include: {
              contact: { select: { id: true, name: true } },
              account: { select: { id: true, name: true } },
              stage: { select: { id: true, name: true, color: true } },
              owner: { select: { id: true, name: true, avatarUrl: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { createdAt: 'desc' },
          }),
          db.deal.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit) } };
      })
      .get('/accounts', async ({ user, query }: any) => {
        const { page = 1, limit = 20 } = query;
        const where: any = { organizationId: user.organizationId };

        const [data, total] = await Promise.all([
          db.account.findMany({
            where,
            include: {
              owner: { select: { id: true, name: true, avatarUrl: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { createdAt: 'desc' },
          }),
          db.account.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit) } };
      })
      .get('/tasks', async ({ user, query }: any) => {
        const { page = 1, limit = 20 } = query;
        const where: any = { organizationId: user.organizationId };

        if (user.role === 'REP') {
          where.assigneeId = user.id;
        }

        const [data, total] = await Promise.all([
          db.task.findMany({
            where,
            include: {
              assignee: { select: { id: true, name: true, avatarUrl: true } },
              contact: { select: { id: true, name: true } },
              deal: { select: { id: true, name: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { dueDate: 'asc' },
          }),
          db.task.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit) } };
      })
      .get('/activities', async ({ user, query }: any) => {
        const { page = 1, limit = 20 } = query;
        const where: any = { organizationId: user.organizationId };

        if (user.role === 'REP') {
          where.createdBy = user.id;
        }

        const [data, total] = await Promise.all([
          db.activity.findMany({
            where,
            include: {
              contact: { select: { id: true, name: true } },
              deal: { select: { id: true, name: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { createdAt: 'desc' },
          }),
          db.activity.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit) } };
      })
      .get('/teams', async ({ user }: any) => {
        const teams = await db.team.findMany({
          where: { organizationId: user.organizationId },
          include: {
            manager: { select: { id: true, name: true, avatarUrl: true } },
            members: { select: { id: true, name: true, avatarUrl: true } },
          },
          orderBy: { name: 'asc' },
        });
        return { data: teams };
      })
      .get('/tags', async ({ user }: any) => {
        const tags = await db.tag.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { name: 'asc' },
        });
        return { data: tags };
      })
      .get('/roles', async ({ user }: any) => {
        const roles = await db.role.findMany({
          where: { organizationId: user.organizationId },
          include: { permissions: true },
          orderBy: { name: 'asc' },
        });
        return { data: roles };
      })
      .get('/notifications', async ({ user }: any) => {
        const notifications = await db.notification.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });
        return { data: notifications };
      })
      .get('/dashboard/stats', async ({ user }: any) => {
        const where: any = { organizationId: user.organizationId };

        const [contactCount, dealCount, taskCount, openDealsValue] = await Promise.all([
          db.contact.count({ where }),
          db.deal.count({ where }),
          db.task.count({ where: { ...where, status: { not: 'COMPLETED' } } }),
          db.deal.aggregate({ where: { ...where, status: 'OPEN' }, _sum: { value: true } }),
        ]);

        return {
          contacts: contactCount,
          deals: dealCount,
          openTasks: taskCount,
          openDealsValue: openDealsValue._sum.value || 0,
        };
      })
  );

export default app;
