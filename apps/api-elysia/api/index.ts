import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { jwt } from '@elysiajs/jwt';

import { db } from '../src/db';
import { healthRoutes } from '../src/health/routes';
import { authRoutes } from '../src/auth/routes';
import { SCOPED_PERMISSIONS, ADMIN_PERMISSIONS, SCOPES } from '../src/types/permissions';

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
      // Public invitation endpoints
      .get('/invitations/:token', async ({ params, set }) => {
        const invitation = await db.invitation.findFirst({
          where: {
            token: params.token,
            acceptedAt: null,
            expiresAt: { gt: new Date() },
          },
          include: {
            organization: { select: { id: true, name: true } },
            invitedBy: { select: { id: true, name: true } },
          },
        });

        if (!invitation) {
          set.status = 404;
          throw new Error('Invitation not found or expired');
        }

        return invitation;
      })
      .post('/invitations/:token/accept', async ({ params, body, set }) => {
        const { password, name } = body as { password: string; name: string };

        const invitation = await db.invitation.findFirst({
          where: {
            token: params.token,
            acceptedAt: null,
            expiresAt: { gt: new Date() },
          },
        });

        if (!invitation) {
          set.status = 404;
          throw new Error('Invitation not found or expired');
        }

        // Check if user already exists
        const existingUser = await db.user.findUnique({
          where: { email: invitation.email },
        });

        if (existingUser) {
          set.status = 400;
          throw new Error('User with this email already exists');
        }

        // Hash password
        const hasher = await import('bcryptjs');
        const passwordHash = await hasher.default.hash(password, 10);

        // Create user and mark invitation as accepted
        const [user] = await db.$transaction([
          db.user.create({
            data: {
              email: invitation.email,
              name: name || invitation.email.split('@')[0],
              passwordHash,
              organizationId: invitation.organizationId,
              customRoleId: invitation.customRoleId,
              teamId: invitation.teamId,
              role: invitation.role,
            },
          }),
          db.invitation.update({
            where: { id: invitation.id },
            data: { acceptedAt: new Date(), status: 'ACCEPTED' },
          }),
        ]);

        return { message: 'Invitation accepted', userId: user.id };
      })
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
        const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc', search, status, accountId, leadSourceId, tagId, ownerId } = query;
        const where: any = { organizationId: user.organizationId };

        if (user.role === 'REP') {
          where.ownerId = user.id;
        }
        if (search) {
          where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
          ];
        }
        if (status) where.status = status;
        if (accountId) where.accountId = accountId;
        if (leadSourceId) where.leadSourceId = leadSourceId;
        if (tagId) where.tags = { some: { tagId } };
        if (ownerId) where.ownerId = ownerId;

        const [data, total] = await Promise.all([
          db.contact.findMany({
            where,
            include: {
              account: { select: { id: true, name: true } },
              tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
              owner: { select: { id: true, name: true, avatarUrl: true } },
              leadSource: { select: { id: true, name: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { [sortBy as string]: sortOrder },
          }),
          db.contact.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) } };
      })
      .get('/contacts/:id', async ({ user, params, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const contact = await db.contact.findFirst({
          where,
          include: {
            account: { select: { id: true, name: true } },
            tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
            owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
            leadSource: { select: { id: true, name: true } },
            deals: {
              select: {
                id: true,
                name: true,
                value: true,
                stage: { select: { id: true, name: true } },
                status: true,
              },
            },
            activities: { orderBy: { createdAt: 'desc' }, take: 10 },
            tasks: { where: { status: { not: 'COMPLETED' } }, orderBy: { dueDate: 'asc' }, take: 5 },
          },
        });

        if (!contact) {
          set.status = 404;
          throw new Error('Contact not found');
        }

        return contact;
      })
      .post('/contacts', async ({ user, body }: any) => {
        const { tagIds, ...contactData } = body;

        const contact = await db.contact.create({
          data: {
            ...contactData,
            organizationId: user.organizationId,
            ownerId: user.id,
            createdBy: user.id,
            updatedBy: user.id,
            ...(tagIds?.length && {
              tags: { create: tagIds.map((tagId: string) => ({ tagId })) },
            }),
          },
          include: {
            account: { select: { id: true, name: true } },
            tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
            owner: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        return contact;
      })
      .patch('/contacts/:id', async ({ user, params, body, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.contact.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Contact not found');
        }

        const { tagIds, ...contactData } = body;

        const contact = await db.contact.update({
          where: { id: params.id },
          data: {
            ...contactData,
            updatedBy: user.id,
            ...(tagIds && {
              tags: {
                deleteMany: {},
                create: tagIds.map((tagId: string) => ({ tagId })),
              },
            }),
          },
          include: {
            account: { select: { id: true, name: true } },
            tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
            owner: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        return contact;
      })
      .delete('/contacts/:id', async ({ user, params, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.contact.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Contact not found');
        }

        await db.contact.update({
          where: { id: params.id },
          data: { deletedAt: new Date(), updatedBy: user.id },
        });

        return { message: 'Contact deleted successfully' };
      })
      .post('/contacts/bulk/delete', async ({ user, body }: any) => {
        const { ids } = body;
        const where: any = { organizationId: user.organizationId, id: { in: ids } };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const result = await db.contact.updateMany({
          where,
          data: { deletedAt: new Date(), updatedBy: user.id },
        });

        return { deleted: result.count };
      })
      .post('/contacts/bulk/tags', async ({ user, body }: any) => {
        const { ids, tagIds } = body;
        const where: any = { organizationId: user.organizationId, id: { in: ids } };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const contacts = await db.contact.findMany({
          where,
          select: { id: true },
        });

        await db.$transaction([
          db.contactTag.deleteMany({ where: { contactId: { in: ids } } }),
          db.contactTag.createMany({
            data: contacts.flatMap((contact: any) =>
              tagIds.map((tagId: string) => ({ contactId: contact.id, tagId }))
            ),
          }),
        ]);

        return { updated: contacts.length };
      })
      .post('/contacts/bulk/owner', async ({ user, body }: any) => {
        const { ids, ownerId } = body;
        const where: any = { organizationId: user.organizationId, id: { in: ids } };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const result = await db.contact.updateMany({
          where,
          data: { ownerId, updatedBy: user.id },
        });

        return { updated: result.count };
      })
      .get('/deals', async ({ user, query }: any) => {
        const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc', search, status, stageId, ownerId } = query;
        const where: any = { organizationId: user.organizationId };

        if (user.role === 'REP') {
          where.ownerId = user.id;
        }
        if (search) {
          where.OR = [{ name: { contains: search, mode: 'insensitive' } }];
        }
        if (status) where.status = status;
        if (stageId) where.stageId = stageId;
        if (ownerId) where.ownerId = ownerId;

        const [data, total] = await Promise.all([
          db.deal.findMany({
            where,
            include: {
              stage: { select: { id: true, name: true, color: true, order: true } },
              contact: { select: { id: true, name: true } },
              account: { select: { id: true, name: true } },
              owner: { select: { id: true, name: true, avatarUrl: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { [sortBy as string]: sortOrder },
          }),
          db.deal.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) } };
      })
      .get('/deals/pipeline', async ({ user }: any) => {
        const where: any = { organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const stages = await db.dealStage.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { order: 'asc' },
          include: {
            deals: {
              where: { ...where, status: 'OPEN' },
              include: {
                contact: { select: { id: true, name: true } },
                account: { select: { id: true, name: true } },
                owner: { select: { id: true, name: true, avatarUrl: true } },
              },
              orderBy: { updatedAt: 'desc' },
            },
          },
        });

        return stages;
      })
      .get('/deals/won-reasons', async ({ user }: any) => {
        return db.wonReason.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { name: 'asc' },
        });
      })
      .get('/deals/lost-reasons', async ({ user }: any) => {
        return db.lostReason.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { name: 'asc' },
        });
      })
      .get('/deals/:id', async ({ user, params, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const deal = await db.deal.findFirst({
          where,
          include: {
            stage: true,
            contact: { select: { id: true, name: true, email: true, phone: true } },
            account: { select: { id: true, name: true } },
            owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
            lostReason: true,
            wonReason: true,
            activities: { orderBy: { createdAt: 'desc' }, take: 10 },
            tasks: { where: { status: { not: 'COMPLETED' } }, orderBy: { dueDate: 'asc' }, take: 5 },
          },
        });

        if (!deal) {
          set.status = 404;
          throw new Error('Deal not found');
        }

        return deal;
      })
      .post('/deals', async ({ user, body }: any) => {
        const deal = await db.deal.create({
          data: {
            ...body,
            organizationId: user.organizationId,
            ownerId: user.id,
            createdBy: user.id,
            updatedBy: user.id,
            status: 'OPEN',
          },
          include: {
            stage: { select: { id: true, name: true, color: true } },
            contact: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
            owner: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        return deal;
      })
      .patch('/deals/:id', async ({ user, params, body, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.deal.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Deal not found');
        }

        const deal = await db.deal.update({
          where: { id: params.id },
          data: { ...body, updatedBy: user.id },
          include: {
            stage: { select: { id: true, name: true, color: true } },
            contact: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
            owner: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        return deal;
      })
      .patch('/deals/:id/move', async ({ user, params, body, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.deal.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Deal not found');
        }

        const deal = await db.deal.update({
          where: { id: params.id },
          data: { stageId: body.stageId, updatedBy: user.id },
          include: {
            stage: { select: { id: true, name: true, color: true } },
          },
        });

        return deal;
      })
      .post('/deals/:id/close', async ({ user, params, body, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.deal.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Deal not found');
        }

        const deal = await db.deal.update({
          where: { id: params.id },
          data: {
            status: body.status,
            ...(body.status === 'WON' ? { wonReasonId: body.reasonId } : { lostReasonId: body.reasonId }),
            actualCloseDate: new Date(),
            updatedBy: user.id,
          },
          include: {
            stage: { select: { id: true, name: true, color: true } },
            lostReason: true,
            wonReason: true,
          },
        });

        return deal;
      })
      .post('/deals/:id/reopen', async ({ user, params, body, set }: any) => {
        const { stageId } = body;
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.deal.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Deal not found');
        }

        const deal = await db.deal.update({
          where: { id: params.id },
          data: {
            status: 'OPEN',
            stageId,
            lostReasonId: null,
            wonReasonId: null,
            actualCloseDate: null,
            updatedBy: user.id,
          },
          include: {
            stage: { select: { id: true, name: true, color: true } },
          },
        });

        return deal;
      })
      .delete('/deals/:id', async ({ user, params, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.deal.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Deal not found');
        }

        await db.deal.update({
          where: { id: params.id },
          data: { deletedAt: new Date(), updatedBy: user.id },
        });

        return { message: 'Deal deleted successfully' };
      })
      .get('/accounts', async ({ user, query }: any) => {
        const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc', search, industry, tagId, ownerId } = query;
        const where: any = { organizationId: user.organizationId, deletedAt: null };

        if (user.role === 'REP') {
          where.ownerId = user.id;
        }
        if (search) {
          where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { website: { contains: search, mode: 'insensitive' } },
          ];
        }
        if (industry) where.industry = industry;
        if (tagId) where.tags = { some: { tagId } };
        if (ownerId) where.ownerId = ownerId;

        const [data, total] = await Promise.all([
          db.account.findMany({
            where,
            include: {
              tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
              owner: { select: { id: true, name: true, avatarUrl: true } },
              _count: { select: { contacts: true, deals: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { [sortBy as string]: sortOrder },
          }),
          db.account.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) } };
      })
      .get('/accounts/:id', async ({ user, params, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id, deletedAt: null };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const account = await db.account.findFirst({
          where,
          include: {
            tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
            owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
            contacts: { select: { id: true, name: true, email: true, phone: true, title: true } },
            deals: {
              select: {
                id: true,
                name: true,
                value: true,
                status: true,
                stage: { select: { id: true, name: true } },
              },
            },
          },
        });

        if (!account) {
          set.status = 404;
          throw new Error('Account not found');
        }

        return account;
      })
      .post('/accounts', async ({ user, body }: any) => {
        const { tagIds, ...accountData } = body;

        const account = await db.account.create({
          data: {
            ...accountData,
            organizationId: user.organizationId,
            ownerId: user.id,
            createdBy: user.id,
            updatedBy: user.id,
            ...(tagIds?.length && {
              tags: { create: tagIds.map((tagId: string) => ({ tagId })) },
            }),
          },
          include: {
            tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
            owner: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        return account;
      })
      .patch('/accounts/:id', async ({ user, params, body, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id, deletedAt: null };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.account.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Account not found');
        }

        const { tagIds, ...accountData } = body;

        const account = await db.account.update({
          where: { id: params.id },
          data: {
            ...accountData,
            updatedBy: user.id,
            ...(tagIds && {
              tags: {
                deleteMany: {},
                create: tagIds.map((tagId: string) => ({ tagId })),
              },
            }),
          },
          include: {
            tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
            owner: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        return account;
      })
      .delete('/accounts/:id', async ({ user, params, set }: any) => {
        const where: any = { organizationId: user.organizationId, id: params.id, deletedAt: null };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const existing = await db.account.findFirst({ where });
        if (!existing) {
          set.status = 404;
          throw new Error('Account not found');
        }

        await db.account.update({
          where: { id: params.id },
          data: { deletedAt: new Date(), updatedBy: user.id },
        });

        return { message: 'Account deleted successfully' };
      })
      .post('/accounts/bulk/delete', async ({ user, body }: any) => {
        const { ids } = body;
        const where: any = { organizationId: user.organizationId, id: { in: ids }, deletedAt: null };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const result = await db.account.updateMany({
          where,
          data: { deletedAt: new Date(), updatedBy: user.id },
        });

        return { deleted: result.count };
      })
      .post('/accounts/bulk/tags', async ({ user, body }: any) => {
        const { ids, tagIds } = body;
        const where: any = { organizationId: user.organizationId, id: { in: ids }, deletedAt: null };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const accounts = await db.account.findMany({
          where,
          select: { id: true },
        });

        await db.$transaction([
          db.accountTag.deleteMany({ where: { accountId: { in: ids } } }),
          db.accountTag.createMany({
            data: accounts.flatMap((account: any) =>
              tagIds.map((tagId: string) => ({ accountId: account.id, tagId }))
            ),
          }),
        ]);

        return { updated: accounts.length };
      })
      .post('/accounts/bulk/owner', async ({ user, body }: any) => {
        const { ids, ownerId } = body;
        const where: any = { organizationId: user.organizationId, id: { in: ids }, deletedAt: null };
        if (user.role === 'REP') {
          where.ownerId = user.id;
        }

        const result = await db.account.updateMany({
          where,
          data: { ownerId, updatedBy: user.id },
        });

        return { updated: result.count };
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
      .get('/roles/permissions', () => {
        return {
          scopedPermissions: SCOPED_PERMISSIONS,
          adminPermissions: ADMIN_PERMISSIONS,
          scopes: SCOPES,
        };
      })
      .get('/notifications', async ({ user }: any) => {
        const notifications = await db.notification.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });
        return { data: notifications };
      })
      .get('/dashboard/stats', async ({ user, set }: any) => {
        try {
        const where: any = { organizationId: user.organizationId, deletedAt: null };
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        // Fetch data sequentially to avoid connection pool exhaustion
        const dealStages = await db.dealStage.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { order: 'asc' },
        });

        const deals = await db.deal.findMany({
          where: { ...where, status: 'OPEN' },
          include: {
            contact: true,
            account: true,
            owner: { select: { id: true, name: true } },
            stage: { select: { id: true, name: true, probability: true, order: true } },
          },
          orderBy: { updatedAt: 'desc' },
          take: 20,
        });

        const tasks = await db.task.findMany({
          where: {
            organizationId: user.organizationId,
            deletedAt: null,
            status: { not: 'COMPLETED' },
            dueDate: { lte: endOfMonth },
          },
          include: {
            deal: { select: { id: true, name: true } },
            contact: { select: { id: true, name: true } },
            assignee: { select: { id: true, name: true } },
          },
          orderBy: { dueDate: 'asc' },
          take: 10,
        });

        const activities = await db.activity.findMany({
          where,
          include: {
            deal: { select: { id: true, name: true } },
            contact: { select: { id: true, name: true } },
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        });

        const wonDeals = await db.deal.findMany({
          where: { ...where, status: 'WON' },
          select: { value: true, createdAt: true, actualCloseDate: true },
        });

        const lostDeals = await db.deal.findMany({
          where: { ...where, status: 'LOST' },
          select: { value: true },
        });

        // Calculate pipeline metrics
        const totalValue = deals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
        const weightedValue = deals.reduce((sum, d) => {
          const prob = d.stage?.probability || 0;
          return sum + (Number(d.value) || 0) * (prob / 100);
        }, 0);

        // Deals by stage
        const dealsByStage = dealStages.map(stage => {
          const stageDeals = deals.filter(d => d.stageId === stage.id);
          return {
            stage: stage.name,
            count: stageDeals.length,
            value: stageDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0),
          };
        });

        // Closing this month
        const closingThisMonth = deals.filter(d => {
          if (!d.expectedCloseDate) return false;
          const closeDate = new Date(d.expectedCloseDate);
          return closeDate >= startOfMonth && closeDate <= endOfMonth;
        });

        // Performance metrics
        const totalWonValue = wonDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
        const totalDeals = wonDeals.length + lostDeals.length;
        const winRate = totalDeals > 0 ? (wonDeals.length / totalDeals) * 100 : 0;
        const avgDealSize = wonDeals.length > 0 ? totalWonValue / wonDeals.length : 0;

        // Average sales cycle (days from created to closed for won deals)
        const salesCycles = wonDeals
          .filter(d => d.actualCloseDate && d.createdAt)
          .map(d => {
            const created = new Date(d.createdAt);
            const closed = new Date(d.actualCloseDate!);
            return Math.ceil((closed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
          });
        const avgSalesCycle = salesCycles.length > 0
          ? salesCycles.reduce((a, b) => a + b, 0) / salesCycles.length
          : 0;

        // Format deals for frontend
        const formattedDeals = deals.map((d: any) => ({
          id: d.id,
          title: d.name,
          value: Number(d.value) || 0,
          stage: d.stage?.name || 'Unknown',
          probability: d.stage?.probability || 0,
          temperature: d.temperature?.toLowerCase() || 'warm',
          priority: d.priority?.toLowerCase() || 'medium',
          closeDate: d.expectedCloseDate?.toISOString() || '',
          contact: d.contact?.name || '',
          account: d.account?.name || '',
          owner: d.owner?.name || '',
          lastActivity: d.lastActivityAt?.toISOString() || d.updatedAt?.toISOString() || '',
          daysInStage: d.updatedAt
            ? Math.ceil((now.getTime() - new Date(d.updatedAt).getTime()) / (1000 * 60 * 60 * 24))
            : 0,
        }));

        // Format tasks for frontend
        const formattedTasks = tasks.map(t => ({
          id: t.id,
          title: t.title,
          description: t.description || '',
          dueDate: t.dueDate?.toISOString() || '',
          priority: t.priority?.toLowerCase() || 'medium',
          status: t.status?.toLowerCase().replace('_', '-') || 'pending',
          linkedTo: t.deal
            ? { type: 'deal', id: t.deal.id, name: t.deal.name }
            : t.contact
              ? { type: 'contact', id: t.contact.id, name: t.contact.name }
              : { type: 'contact', id: '', name: '' },
          assignee: t.assignee?.name || '',
          isOverdue: t.dueDate ? new Date(t.dueDate) < now : false,
        }));

        // Format activities for frontend
        const formattedActivities = activities.map((a: any) => ({
          id: a.id,
          type: a.type?.toLowerCase() || 'note',
          title: a.subject || a.type || 'Activity',
          description: a.description || '',
          timestamp: a.createdAt?.toISOString() || '',
          duration: a.duration || undefined,
          outcome: a.outcome?.toLowerCase() || undefined,
          linkedTo: a.deal
            ? { type: 'deal', id: a.deal.id, name: a.deal.name }
            : a.contact
              ? { type: 'contact', id: a.contact.id, name: a.contact.name }
              : { type: 'contact', id: '', name: '' },
          contact: a.contact?.name || '',
          user: a.user?.name || '',
        }));

        // At-risk alerts (deals with no activity for more than 14 days)
        const stalledDeals = deals.filter(d => {
          const lastActivity = d.lastActivityAt || d.updatedAt;
          if (!lastActivity) return false;
          const daysSinceActivity = Math.ceil(
            (now.getTime() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24)
          );
          return daysSinceActivity > 14;
        });

        const atRiskAlerts = stalledDeals.slice(0, 5).map(d => {
          const lastActivity = d.lastActivityAt || d.updatedAt;
          const daysStalled = lastActivity
            ? Math.ceil((now.getTime() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24))
            : 0;
          return {
            id: `stalled-${d.id}`,
            type: 'stalled-deal',
            severity: 'medium',
            title: `${d.name} is stalled`,
            description: `This deal has had no activity for ${daysStalled} days`,
            linkedTo: { type: 'deal', id: d.id, name: d.name },
            daysStalled,
            suggestedAction: 'Schedule a follow-up call or meeting',
          };
        });

        return {
          pipelineMetrics: {
            totalValue,
            weightedValue,
            dealCount: deals.length,
            dealsByStage,
            closingThisMonth: {
              count: closingThisMonth.length,
              value: closingThisMonth.reduce((sum, d) => sum + (Number(d.value) || 0), 0),
            },
          },
          performanceMetrics: {
            winRate: Math.round(winRate * 10) / 10,
            closeRate: Math.round(winRate * 10) / 10,
            revenueTarget: 100000,
            revenueAchieved: totalWonValue,
            revenueProgress: Math.min(100, Math.round((totalWonValue / 100000) * 100)),
            dealsWon: wonDeals.length,
            dealsLost: lostDeals.length,
            avgDealSize: Math.round(avgDealSize),
            avgSalesCycle: Math.round(avgSalesCycle),
          },
          dealStages: dealStages.map(s => ({
            id: s.id,
            name: s.name,
            probability: s.probability,
            order: s.order,
          })),
          deals: formattedDeals,
          tasks: formattedTasks,
          activities: formattedActivities,
          atRiskAlerts,
        };
        } catch (error: any) {
          console.error('Dashboard stats error:', error);
          set.status = 500;
          return { error: 'Failed to load dashboard', message: error?.message || 'Unknown error' };
        }
      })
      // Playbooks
      .get('/playbooks', async ({ user }: any) => {
        const playbooks = await db.playbook.findMany({
          where: { organizationId: user.organizationId },
          include: {
            stageConfigs: {
              include: {
                dealStage: { select: { id: true, name: true } },
                steps: { orderBy: { order: 'asc' } },
              },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { name: 'asc' },
        });
        return { data: playbooks };
      })
      .get('/playbooks/:id', async ({ user, params, set }: any) => {
        const playbook = await db.playbook.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: {
            stageConfigs: {
              include: {
                dealStage: { select: { id: true, name: true } },
                steps: {
                  include: { taskTemplate: true },
                  orderBy: { order: 'asc' },
                },
              },
              orderBy: { order: 'asc' },
            },
          },
        });
        if (!playbook) {
          set.status = 404;
          throw new Error('Playbook not found');
        }
        return playbook;
      })
      .post('/playbooks', async ({ user, body }: any) => {
        const { name, description, isActive = true } = body;
        const playbook = await db.playbook.create({
          data: {
            organizationId: user.organizationId,
            name,
            description,
            isActive,
            createdById: user.id,
          },
        });
        return playbook;
      })
      .patch('/playbooks/:id', async ({ user, params, body, set }: any) => {
        const existing = await db.playbook.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Playbook not found');
        }
        const playbook = await db.playbook.update({
          where: { id: params.id },
          data: body,
        });
        return playbook;
      })
      .delete('/playbooks/:id', async ({ user, params, set }: any) => {
        const existing = await db.playbook.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Playbook not found');
        }
        await db.playbook.delete({ where: { id: params.id } });
        return { message: 'Playbook deleted' };
      })
      // Playbook Stage Configs
      .post('/playbooks/:id/stages', async ({ user, params, body, set }: any) => {
        const playbook = await db.playbook.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!playbook) {
          set.status = 404;
          throw new Error('Playbook not found');
        }
        const { dealStageId, order } = body;
        const stageConfig = await db.playbookStageConfig.create({
          data: {
            playbookId: params.id,
            dealStageId,
            order,
          },
          include: {
            dealStage: { select: { id: true, name: true } },
          },
        });
        return stageConfig;
      })
      .patch('/playbooks/stages/:stageId', async ({ user, params, body, set }: any) => {
        const stageConfig = await db.playbookStageConfig.findFirst({
          where: { id: params.stageId },
          include: { playbook: true },
        });
        if (!stageConfig || stageConfig.playbook.organizationId !== user.organizationId) {
          set.status = 404;
          throw new Error('Stage config not found');
        }
        const updated = await db.playbookStageConfig.update({
          where: { id: params.stageId },
          data: body,
          include: {
            dealStage: { select: { id: true, name: true } },
          },
        });
        return updated;
      })
      .delete('/playbooks/stages/:stageId', async ({ user, params, set }: any) => {
        const stageConfig = await db.playbookStageConfig.findFirst({
          where: { id: params.stageId },
          include: { playbook: true },
        });
        if (!stageConfig || stageConfig.playbook.organizationId !== user.organizationId) {
          set.status = 404;
          throw new Error('Stage config not found');
        }
        await db.playbookStageConfig.delete({ where: { id: params.stageId } });
        return { message: 'Stage config deleted' };
      })
      // Playbook Steps
      .post('/playbooks/stages/:stageId/steps', async ({ user, params, body, set }: any) => {
        const stageConfig = await db.playbookStageConfig.findFirst({
          where: { id: params.stageId },
          include: { playbook: true },
        });
        if (!stageConfig || stageConfig.playbook.organizationId !== user.organizationId) {
          set.status = 404;
          throw new Error('Stage config not found');
        }
        const { taskTemplateId, order, dueOffsetMinutes = 60, relativeTo = 'STAGE_ENTRY' } = body;
        const step = await db.playbookStep.create({
          data: {
            stageConfigId: params.stageId,
            taskTemplateId,
            order,
            dueOffsetMinutes,
            relativeTo,
          },
          include: {
            taskTemplate: { select: { id: true, title: true } },
          },
        });
        return step;
      })
      .patch('/playbooks/steps/:stepId', async ({ user, params, body, set }: any) => {
        const step = await db.playbookStep.findFirst({
          where: { id: params.stepId },
          include: { stageConfig: { include: { playbook: true } } },
        });
        if (!step || step.stageConfig.playbook.organizationId !== user.organizationId) {
          set.status = 404;
          throw new Error('Step not found');
        }
        const updated = await db.playbookStep.update({
          where: { id: params.stepId },
          data: body,
          include: {
            taskTemplate: { select: { id: true, title: true } },
          },
        });
        return updated;
      })
      .delete('/playbooks/steps/:stepId', async ({ user, params, set }: any) => {
        const step = await db.playbookStep.findFirst({
          where: { id: params.stepId },
          include: { stageConfig: { include: { playbook: true } } },
        });
        if (!step || step.stageConfig.playbook.organizationId !== user.organizationId) {
          set.status = 404;
          throw new Error('Step not found');
        }
        await db.playbookStep.delete({ where: { id: params.stepId } });
        return { message: 'Step deleted' };
      })
      .post('/playbooks/steps/:stepId/reorder', async ({ user, params, body, set }: any) => {
        const step = await db.playbookStep.findFirst({
          where: { id: params.stepId },
          include: { stageConfig: { include: { playbook: true } } },
        });
        if (!step || step.stageConfig.playbook.organizationId !== user.organizationId) {
          set.status = 404;
          throw new Error('Step not found');
        }
        const { newOrder } = body;
        const updated = await db.playbookStep.update({
          where: { id: params.stepId },
          data: { order: newOrder },
        });
        return updated;
      })
      // Approval Rules
      .get('/approval-rules', async ({ user }: any) => {
        const rules = await db.approvalRule.findMany({
          where: { organizationId: user.organizationId },
          include: {
            team: { select: { id: true, name: true } },
            createdBy: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        });
        return { data: rules };
      })
      .get('/approval-rules/:id', async ({ user, params, set }: any) => {
        const rule = await db.approvalRule.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: {
            team: { select: { id: true, name: true } },
            createdBy: { select: { id: true, name: true } },
            pendingApprovals: {
              where: { status: 'PENDING' },
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
          },
        });
        if (!rule) {
          set.status = 404;
          throw new Error('Approval rule not found');
        }
        return rule;
      })
      .post('/approval-rules', async ({ user, body }: any) => {
        const { name, entityType, actionType, conditions, teamId, isEnabled = true } = body;
        const rule = await db.approvalRule.create({
          data: {
            organizationId: user.organizationId,
            name,
            entityType,
            actionType,
            conditions,
            teamId,
            isEnabled,
            createdById: user.id,
          },
        });
        return rule;
      })
      .patch('/approval-rules/:id', async ({ user, params, body, set }: any) => {
        const existing = await db.approvalRule.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Approval rule not found');
        }
        const rule = await db.approvalRule.update({
          where: { id: params.id },
          data: body,
        });
        return rule;
      })
      .delete('/approval-rules/:id', async ({ user, params, set }: any) => {
        const existing = await db.approvalRule.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Approval rule not found');
        }
        await db.approvalRule.delete({ where: { id: params.id } });
        return { message: 'Approval rule deleted' };
      })
      // Pending Approvals
      .get('/pending-approvals', async ({ user }: any) => {
        const approvals = await db.pendingApproval.findMany({
          where: {
            organizationId: user.organizationId,
            OR: [
              { requesterId: user.id },
              { approvalRule: { createdById: user.id } },
              { approvalRule: { team: { managerId: user.id } } },
            ],
          },
          include: {
            approvalRule: { select: { id: true, name: true } },
            requester: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        });
        return { data: approvals };
      })
      .get('/pending-approvals/count', async ({ user }: any) => {
        const count = await db.pendingApproval.count({
          where: {
            organizationId: user.organizationId,
            status: 'PENDING',
            OR: [
              { approvalRule: { createdById: user.id } },
              { approvalRule: { team: { managerId: user.id } } },
            ],
          },
        });
        return { count };
      })
      .get('/pending-approvals/:id', async ({ user, params, set }: any) => {
        const approval = await db.pendingApproval.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: {
            approvalRule: { select: { id: true, name: true, entityType: true, actionType: true } },
            requester: { select: { id: true, name: true, email: true } },
            approver: { select: { id: true, name: true, email: true } },
          },
        });
        if (!approval) {
          set.status = 404;
          throw new Error('Approval not found');
        }
        return approval;
      })
      .post('/pending-approvals/:id/approve', async ({ user, params, body, set }: any) => {
        const approval = await db.pendingApproval.findFirst({
          where: { id: params.id, status: 'PENDING', organizationId: user.organizationId },
        });
        if (!approval) {
          set.status = 404;
          throw new Error('Approval not found');
        }
        const updated = await db.pendingApproval.update({
          where: { id: params.id },
          data: {
            status: 'APPROVED',
            approverId: user.id,
            reviewedAt: new Date(),
            reviewNote: body?.note,
          },
        });
        return updated;
      })
      .post('/pending-approvals/:id/reject', async ({ user, params, body, set }: any) => {
        const approval = await db.pendingApproval.findFirst({
          where: { id: params.id, status: 'PENDING', organizationId: user.organizationId },
        });
        if (!approval) {
          set.status = 404;
          throw new Error('Approval not found');
        }
        const updated = await db.pendingApproval.update({
          where: { id: params.id },
          data: {
            status: 'REJECTED',
            approverId: user.id,
            reviewedAt: new Date(),
            reviewNote: body?.note,
          },
        });
        return updated;
      })
      .delete('/pending-approvals/:id', async ({ user, params, set }: any) => {
        const approval = await db.pendingApproval.findFirst({
          where: { id: params.id, requesterId: user.id, status: 'PENDING', organizationId: user.organizationId },
        });
        if (!approval) {
          set.status = 404;
          throw new Error('Approval not found or cannot be cancelled');
        }
        await db.pendingApproval.delete({ where: { id: params.id } });
        return { message: 'Approval cancelled' };
      })
      // Escalation Policies
      .get('/escalation-policies', async ({ user }: any) => {
        const policies = await db.escalationPolicy.findMany({
          where: { organizationId: user.organizationId },
          orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
        });
        return { data: policies };
      })
      .get('/escalation-policies/:id', async ({ user, params, set }: any) => {
        const policy = await db.escalationPolicy.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!policy) {
          set.status = 404;
          throw new Error('Escalation policy not found');
        }
        return policy;
      })
      .post('/escalation-policies', async ({ user, body }: any) => {
        const { name, thresholds, isDefault = false } = body;
        if (isDefault) {
          await db.escalationPolicy.updateMany({
            where: { organizationId: user.organizationId, isDefault: true },
            data: { isDefault: false },
          });
        }
        const policy = await db.escalationPolicy.create({
          data: {
            organizationId: user.organizationId,
            name,
            thresholds,
            isDefault,
          },
        });
        return policy;
      })
      .patch('/escalation-policies/:id', async ({ user, params, body, set }: any) => {
        const existing = await db.escalationPolicy.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Escalation policy not found');
        }
        if (body.isDefault) {
          await db.escalationPolicy.updateMany({
            where: { organizationId: user.organizationId, isDefault: true },
            data: { isDefault: false },
          });
        }
        const policy = await db.escalationPolicy.update({
          where: { id: params.id },
          data: body,
        });
        return policy;
      })
      .delete('/escalation-policies/:id', async ({ user, params, set }: any) => {
        const existing = await db.escalationPolicy.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Escalation policy not found');
        }
        if (existing.isDefault) {
          set.status = 400;
          throw new Error('Cannot delete default escalation policy');
        }
        await db.escalationPolicy.delete({ where: { id: params.id } });
        return { message: 'Escalation policy deleted' };
      })
      // Trigger Rules
      .get('/trigger-rules', async ({ user }: any) => {
        const rules = await db.triggerRule.findMany({
          where: { organizationId: user.organizationId },
          include: {
            taskTemplate: { select: { id: true, title: true, defaultPriority: true } },
          },
          orderBy: { createdAt: 'desc' },
        });
        return { data: rules };
      })
      .get('/trigger-rules/enabled', async ({ user }: any) => {
        const rules = await db.triggerRule.findMany({
          where: { organizationId: user.organizationId, isEnabled: true },
          include: {
            taskTemplate: { select: { id: true, title: true, defaultPriority: true } },
          },
          orderBy: { createdAt: 'desc' },
        });
        return { data: rules };
      })
      .get('/trigger-rules/:id', async ({ user, params, set }: any) => {
        const rule = await db.triggerRule.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: {
            taskTemplate: true,
          },
        });
        if (!rule) {
          set.status = 404;
          throw new Error('Trigger rule not found');
        }
        return rule;
      })
      .post('/trigger-rules', async ({ user, body }: any) => {
        const { name, triggerType, conditions, taskTemplateId, priorityOverride, dueOffsetMinutes = 60, isEnabled = true } = body;
        const rule = await db.triggerRule.create({
          data: {
            organizationId: user.organizationId,
            name,
            triggerType,
            conditions,
            taskTemplateId,
            priorityOverride,
            dueOffsetMinutes,
            isEnabled,
            createdById: user.id,
          },
        });
        return rule;
      })
      .patch('/trigger-rules/:id', async ({ user, params, body, set }: any) => {
        const existing = await db.triggerRule.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Trigger rule not found');
        }
        const rule = await db.triggerRule.update({
          where: { id: params.id },
          data: body,
        });
        return rule;
      })
      .delete('/trigger-rules/:id', async ({ user, params, set }: any) => {
        const existing = await db.triggerRule.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Trigger rule not found');
        }
        await db.triggerRule.delete({ where: { id: params.id } });
        return { message: 'Trigger rule deleted' };
      })
      .patch('/trigger-rules/:id/toggle', async ({ user, params, set }: any) => {
        const existing = await db.triggerRule.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Trigger rule not found');
        }
        const rule = await db.triggerRule.update({
          where: { id: params.id },
          data: { isEnabled: !existing.isEnabled },
        });
        return rule;
      })
      .post('/trigger-rules/:id/clone', async ({ user, params, set }: any) => {
        const existing = await db.triggerRule.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });
        if (!existing) {
          set.status = 404;
          throw new Error('Trigger rule not found');
        }
        const { id, createdAt, updatedAt, ...data } = existing;
        const cloned = await db.triggerRule.create({
          data: {
            ...data,
            name: `${data.name} (Copy)`,
            createdById: user.id,
          },
        });
        return cloned;
      })
      // Task Templates
      .get('/task-templates', async ({ user }: any) => {
        const templates = await db.taskTemplate.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { title: 'asc' },
        });
        return { data: templates };
      })
      .post('/task-templates', async ({ user, body }: any) => {
        const { title, description, defaultPriority, defaultDuration } = body;
        const template = await db.taskTemplate.create({
          data: {
            organizationId: user.organizationId,
            title,
            description,
            defaultPriority,
            defaultDuration,
            createdById: user.id,
          },
        });
        return template;
      })
      // Lead Sources
      .get('/lead-sources', async ({ user }: any) => {
        const sources = await db.leadSource.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { name: 'asc' },
        });
        return { data: sources };
      })
      .post('/lead-sources', async ({ user, body }: any) => {
        const { name, type = 'other' } = body;
        const source = await db.leadSource.create({
          data: {
            organizationId: user.organizationId,
            name,
            type,
          },
        });
        return source;
      })
      // Deal Stages
      .get('/deal-stages', async ({ user }: any) => {
        const stages = await db.dealStage.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { order: 'asc' },
        });
        return { data: stages };
      })
      .post('/deal-stages', async ({ user, body }: any) => {
        const { name, color = '#3b82f6', probability = 50, order } = body;

        // Auto-calculate order if not provided
        let stageOrder = order;
        if (stageOrder === undefined) {
          const lastStage = await db.dealStage.findFirst({
            where: { organizationId: user.organizationId },
            orderBy: { order: 'desc' },
          });
          stageOrder = (lastStage?.order ?? 0) + 1;
        }

        const stage = await db.dealStage.create({
          data: {
            organizationId: user.organizationId,
            name,
            color,
            probability,
            order: stageOrder,
          },
        });
        return stage;
      })
      .patch('/deal-stages/:id', async ({ user, params, body, set }: any) => {
        console.log('[deal-stages PATCH /:id] Updating stage:', params.id, body);

        const existing = await db.dealStage.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!existing) {
          console.log('[deal-stages PATCH /:id] Stage not found:', params.id);
          set.status = 404;
          return { error: 'Deal stage not found' };
        }

        const { name, color, probability, order } = body;
        const stage = await db.dealStage.update({
          where: { id: params.id },
          data: {
            ...(name !== undefined && { name }),
            ...(color !== undefined && { color }),
            ...(probability !== undefined && { probability }),
            ...(order !== undefined && { order }),
          },
        });

        console.log('[deal-stages PATCH /:id] Stage updated:', stage);
        return stage;
      })
      .patch('/deal-stages/:id/default', async ({ user, params, set }: any) => {
        console.log('[deal-stages PATCH /:id/default] Setting default stage:', params.id);

        const existing = await db.dealStage.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!existing) {
          set.status = 404;
          return { error: 'Deal stage not found' };
        }

        // Remove default from all stages in this org
        await db.dealStage.updateMany({
          where: { organizationId: user.organizationId },
          data: { isDefault: false },
        });

        // Set the new default
        const stage = await db.dealStage.update({
          where: { id: params.id },
          data: { isDefault: true },
        });

        return stage;
      })
      .post('/deal-stages/reorder', async ({ user, body }: any) => {
        console.log('[deal-stages POST /reorder] Reordering stages:', body);

        const { stages } = body as { stages: { id: string; order: number }[] };

        // Update all stages in a transaction
        await db.$transaction(
          stages.map((stage) =>
            db.dealStage.updateMany({
              where: { id: stage.id, organizationId: user.organizationId },
              data: { order: stage.order },
            })
          )
        );

        // Return updated stages
        const updatedStages = await db.dealStage.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { order: 'asc' },
        });

        return { data: updatedStages };
      })
      .delete('/deal-stages/:id', async ({ user, params, set }: any) => {
        console.log('[deal-stages DELETE /:id] Deleting stage:', params.id);

        const existing = await db.dealStage.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!existing) {
          console.log('[deal-stages DELETE /:id] Stage not found:', params.id);
          set.status = 404;
          return { error: 'Deal stage not found' };
        }

        // Check if stage has deals
        const dealsCount = await db.deal.count({
          where: { stageId: params.id },
        });

        if (dealsCount > 0) {
          console.log('[deal-stages DELETE /:id] Stage has deals:', dealsCount);
          set.status = 400;
          return { error: `Cannot delete stage with ${dealsCount} deals. Move or delete the deals first.` };
        }

        await db.dealStage.delete({ where: { id: params.id } });
        console.log('[deal-stages DELETE /:id] Stage deleted successfully');
        return { message: 'Deal stage deleted successfully' };
      })
  );

export default app;
