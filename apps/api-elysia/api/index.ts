import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { jwt } from '@elysiajs/jwt';

import { db } from '../src/db';
import { healthRoutes } from '../src/health/routes';
import { authRoutes } from '../src/auth/routes';
import { passwordResetRoutes } from '../src/auth/password-reset-routes';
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
      .use(passwordResetRoutes)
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
      .post('/contacts/import', async ({ user, body, set }: any) => {
        try {
          const formData = body as { file?: File };
          
          if (!formData.file) {
            set.status = 400;
            return { error: 'No file uploaded' };
          }

          const file = formData.file;
          const csvContent = await file.text();
          
          const lines = csvContent.split('\n').filter((line: string) => line.trim());
          if (lines.length < 2) {
            return { total: 0, success: 0, failed: 0, errors: [] };
          }
          
          const headerLine = lines[0];
          const headers = headerLine.split(',').map((h: string) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
          
          const rows: any[] = [];
          for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map((v: string) => v.trim().replace(/^"|"$/g, ''));
            const row: any = {};
            headers.forEach((header: string, idx: number) => {
              row[header] = values[idx] || '';
            });
            rows.push(row);
          }

          const result = {
            total: rows.length,
            success: 0,
            failed: 0,
            errors: [] as Array<{ row: number; error: string; data: any }>,
          };

          const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
          const mapStatus = (status?: string) => {
            if (!status) return 'LEAD';
            const normalized = status.trim().toUpperCase();
            if (['LEAD', 'PROSPECT', 'CLIENT', 'INACTIVE'].includes(normalized)) return normalized;
            return 'LEAD';
          };

          for (let i = 0; i < rows.length; i++) {
            const row = rows[i];

            try {
              if (!row.name || !row.email) {
                throw new Error('Name and email are required');
              }

              if (!isValidEmail(row.email)) {
                throw new Error('Invalid email format');
              }

              await db.contact.create({
                data: {
                  name: row.name.trim(),
                  email: row.email.trim().toLowerCase(),
                  phone: row.phone?.trim() || null,
                  title: row.title?.trim() || null,
                  status: mapStatus(row.status),
                  organizationId: user.organizationId,
                  ownerId: user.id,
                  createdBy: user.id,
                  updatedBy: user.id,
                },
              });

              result.success++;
            } catch (error: any) {
              result.failed++;
              result.errors.push({
                row: i + 2,
                error: error.message || 'Unknown error',
                data: row,
              });
            }
          }

          return result;
        } catch (error: any) {
          console.error('Import error:', error);
          set.status = 500;
          return { error: error.message || 'Failed to import contacts' };
        }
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
      .post('/deals/won-reasons', async ({ user, body, set }: any) => {
        console.log('[deals/won-reasons POST] Creating won reason:', body);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can create won reasons' };
        }

        const { name, category } = body;

        const reason = await db.wonReason.create({
          data: { name, category, organizationId: user.organizationId },
        });

        console.log('[deals/won-reasons POST] Won reason created:', reason);
        return reason;
      })
      .patch('/deals/won-reasons/:id', async ({ user, params, body, set }: any) => {
        console.log('[deals/won-reasons PATCH /:id] Updating won reason:', params.id);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can update won reasons' };
        }

        const reason = await db.wonReason.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!reason) {
          set.status = 404;
          return { error: 'Won reason not found' };
        }

        const { name, category } = body;

        const updated = await db.wonReason.update({
          where: { id: params.id },
          data: {
            ...(name !== undefined && { name }),
            ...(category !== undefined && { category }),
          },
        });

        console.log('[deals/won-reasons PATCH /:id] Won reason updated:', updated);
        return updated;
      })
      .delete('/deals/won-reasons/:id', async ({ user, params, set }: any) => {
        console.log('[deals/won-reasons DELETE /:id] Deleting won reason:', params.id);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can delete won reasons' };
        }

        const reason = await db.wonReason.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!reason) {
          set.status = 404;
          return { error: 'Won reason not found' };
        }

        await db.wonReason.delete({ where: { id: params.id } });
        console.log('[deals/won-reasons DELETE /:id] Won reason deleted successfully');
        return { message: 'Won reason deleted successfully' };
      })
      .get('/deals/lost-reasons', async ({ user }: any) => {
        return db.lostReason.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { name: 'asc' },
        });
      })
      .post('/deals/lost-reasons', async ({ user, body, set }: any) => {
        console.log('[deals/lost-reasons POST] Creating lost reason:', body);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can create lost reasons' };
        }

        const { name, category } = body;

        const reason = await db.lostReason.create({
          data: { name, category, organizationId: user.organizationId },
        });

        console.log('[deals/lost-reasons POST] Lost reason created:', reason);
        return reason;
      })
      .patch('/deals/lost-reasons/:id', async ({ user, params, body, set }: any) => {
        console.log('[deals/lost-reasons PATCH /:id] Updating lost reason:', params.id);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can update lost reasons' };
        }

        const reason = await db.lostReason.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!reason) {
          set.status = 404;
          return { error: 'Lost reason not found' };
        }

        const { name, category } = body;

        const updated = await db.lostReason.update({
          where: { id: params.id },
          data: {
            ...(name !== undefined && { name }),
            ...(category !== undefined && { category }),
          },
        });

        console.log('[deals/lost-reasons PATCH /:id] Lost reason updated:', updated);
        return updated;
      })
      .delete('/deals/lost-reasons/:id', async ({ user, params, set }: any) => {
        console.log('[deals/lost-reasons DELETE /:id] Deleting lost reason:', params.id);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can delete lost reasons' };
        }

        const reason = await db.lostReason.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!reason) {
          set.status = 404;
          return { error: 'Lost reason not found' };
        }

        await db.lostReason.delete({ where: { id: params.id } });
        console.log('[deals/lost-reasons DELETE /:id] Lost reason deleted successfully');
        return { message: 'Lost reason deleted successfully' };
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
        const { stageId, value, expectedCloseDate, ...rest } = body;
        
        // Get stage to get probability
        const stage = await db.dealStage.findFirst({
          where: { id: stageId, organizationId: user.organizationId },
        });
        
        if (!stage) {
          throw new Error('Deal stage not found');
        }
        
        const probability = stage.probability;
        const weightedValue = (Number(value) * probability) / 100;
        
        const deal = await db.deal.create({
          data: {
            ...rest,
            stageId,
            value,
            probability,
            weightedValue,
            expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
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
        const { page = 1, limit = 20, status, priority, assigneeId, dealId, contactId, accountId } = query;
        const where: any = { organizationId: user.organizationId };

        if (user.role === 'REP') {
          where.assigneeId = user.id;
        }

        if (status) where.status = status;
        if (priority) where.priority = priority;
        if (assigneeId) where.assigneeId = assigneeId;
        if (dealId) where.dealId = dealId;
        if (contactId) where.contactId = contactId;
        if (accountId) where.accountId = accountId;

        const [data, total] = await Promise.all([
          db.task.findMany({
            where,
            include: {
              assignee: { select: { id: true, name: true, avatarUrl: true } },
              contact: { select: { id: true, name: true } },
              deal: { select: { id: true, name: true } },
              account: { select: { id: true, name: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { dueDate: 'asc' },
          }),
          db.task.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit) } };
      })
      .get('/tasks/my', async ({ user }: any) => {
        console.log('[tasks GET /my] Fetching my tasks');

        const tasks = await db.task.findMany({
          where: {
            assigneeId: user.id,
            organizationId: user.organizationId,
            status: { not: 'COMPLETED' },
          },
          include: {
            contact: { select: { id: true, name: true } },
            deal: { select: { id: true, name: true, value: true } },
            account: { select: { id: true, name: true } },
          },
          orderBy: [
            { priority: 'desc' },
            { dueDate: 'asc' },
          ],
        });

        console.log('[tasks GET /my] Found', tasks.length, 'tasks');
        return { data: tasks };
      })
      .get('/tasks/:id', async ({ user, params, set }: any) => {
        console.log('[tasks GET /:id] Fetching task:', params.id);

        const where: any = { id: params.id, organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.assigneeId = user.id;
        }

        const task = await db.task.findFirst({
          where,
          include: {
            assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
            contact: { select: { id: true, name: true, email: true, phone: true } },
            deal: { select: { id: true, name: true, value: true, stage: { select: { id: true, name: true } } } },
            account: { select: { id: true, name: true, website: true } },
            createdBy: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        if (!task) {
          console.log('[tasks GET /:id] Task not found:', params.id);
          set.status = 404;
          return { error: 'Task not found' };
        }

        console.log('[tasks GET /:id] Task found:', task);
        return task;
      })
      .post('/tasks', async ({ user, body }: any) => {
        console.log('[tasks POST] Creating task:', body);

        const { title, description, dueDate, priority = 'MEDIUM', assigneeId, dealId, contactId, accountId } = body;

        const task = await db.task.create({
          data: {
            title,
            description,
            dueDate: dueDate ? new Date(dueDate) : null,
            priority,
            assigneeId: assigneeId || user.id,
            dealId,
            contactId,
            accountId,
            organizationId: user.organizationId,
            createdById: user.id,
            status: 'TODO',
          },
          include: {
            assignee: { select: { id: true, name: true, avatarUrl: true } },
            contact: { select: { id: true, name: true } },
            deal: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
          },
        });

        console.log('[tasks POST] Task created:', task);
        return task;
      })
      .patch('/tasks/:id', async ({ user, params, body, set }: any) => {
        console.log('[tasks PATCH /:id] Updating task:', params.id, body);

        const where: any = { id: params.id, organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.assigneeId = user.id;
        }

        const existing = await db.task.findFirst({ where });
        if (!existing) {
          console.log('[tasks PATCH /:id] Task not found:', params.id);
          set.status = 404;
          return { error: 'Task not found' };
        }

        const { title, description, dueDate, priority, assigneeId, status } = body;

        const task = await db.task.update({
          where: { id: params.id },
          data: {
            ...(title !== undefined && { title }),
            ...(description !== undefined && { description }),
            ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
            ...(priority !== undefined && { priority }),
            ...(assigneeId !== undefined && { assigneeId }),
            ...(status !== undefined && { status }),
          },
          include: {
            assignee: { select: { id: true, name: true, avatarUrl: true } },
            contact: { select: { id: true, name: true } },
            deal: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
          },
        });

        console.log('[tasks PATCH /:id] Task updated:', task);
        return task;
      })
      .delete('/tasks/:id', async ({ user, params, set }: any) => {
        console.log('[tasks DELETE /:id] Deleting task:', params.id);

        const where: any = { id: params.id, organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.assigneeId = user.id;
        }

        const existing = await db.task.findFirst({ where });
        if (!existing) {
          console.log('[tasks DELETE /:id] Task not found:', params.id);
          set.status = 404;
          return { error: 'Task not found' };
        }

        await db.task.delete({ where: { id: params.id } });
        console.log('[tasks DELETE /:id] Task deleted successfully');
        return { message: 'Task deleted successfully' };
      })
      .post('/tasks/:id/complete', async ({ user, params, set }: any) => {
        console.log('[tasks POST /:id/complete] Completing task:', params.id);

        const where: any = { id: params.id, organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.assigneeId = user.id;
        }

        const existing = await db.task.findFirst({ where });
        if (!existing) {
          console.log('[tasks POST /:id/complete] Task not found:', params.id);
          set.status = 404;
          return { error: 'Task not found' };
        }

        const task = await db.task.update({
          where: { id: params.id },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
          },
          include: {
            assignee: { select: { id: true, name: true, avatarUrl: true } },
            contact: { select: { id: true, name: true } },
            deal: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
          },
        });

        console.log('[tasks POST /:id/complete] Task completed:', task);
        return task;
      })
      .post('/tasks/:id/snooze', async ({ user, params, body, set }: any) => {
        console.log('[tasks POST /:id/snooze] Snoozing task:', params.id);

        const where: any = { id: params.id, organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.assigneeId = user.id;
        }

        const existing = await db.task.findFirst({ where });
        if (!existing) {
          console.log('[tasks POST /:id/snooze] Task not found:', params.id);
          set.status = 404;
          return { error: 'Task not found' };
        }

        const { until } = body;

        if (!until) {
          set.status = 400;
          return { error: 'until date is required' };
        }

        const task = await db.task.update({
          where: { id: params.id },
          data: {
            dueDate: new Date(until),
            snoozedUntil: new Date(),
          },
          include: {
            assignee: { select: { id: true, name: true, avatarUrl: true } },
            contact: { select: { id: true, name: true } },
            deal: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
          },
        });

        console.log('[tasks POST /:id/snooze] Task snoozed:', task);
        return task;
      })
      .get('/activities', async ({ user, query }: any) => {
        const { page = 1, limit = 20, type, dealId, contactId, accountId, includeSystem, includeDeleted } = query;
        const where: any = { organizationId: user.organizationId };

        if (user.role === 'REP') {
          where.userId = user.id;
        }

        if (type) where.type = type;
        if (dealId) where.dealId = dealId;
        if (contactId) where.contactId = contactId;
        if (accountId) where.accountId = accountId;
        // Note: 'SYSTEM' is not a valid ActivityType enum value, so we skip this filter
        // The ActivityType enum values are: CALL, EMAIL, MEETING, NOTE, STAGE_CHANGE, VALUE_CHANGE, DEAL_WON, DEAL_LOST, DEAL_CREATED, STATUS_CHANGE, DEAL_REOPENED
        if (includeDeleted !== 'true') {
          where.deletedAt = null;
        }

        const [data, total] = await Promise.all([
          db.activity.findMany({
            where,
            include: {
              contact: { select: { id: true, name: true } },
              deal: { select: { id: true, name: true } },
              account: { select: { id: true, name: true } },
              user: { select: { id: true, name: true, avatarUrl: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { createdAt: 'desc' },
          }),
          db.activity.count({ where }),
        ]);

        return { data, meta: { total, page: Number(page), limit: Number(limit) } };
      })
      .get('/activities/deal/:dealId', async ({ user, params }: any) => {
        console.log('[activities GET /deal/:dealId] Fetching activities for deal:', params.dealId);

        const activities = await db.activity.findMany({
          where: {
            dealId: params.dealId,
            organizationId: user.organizationId,
          },
          include: {
            contact: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'desc' },
        });

        console.log('[activities GET /deal/:dealId] Found', activities.length, 'activities');
        return { data: activities };
      })
      .get('/activities/:id', async ({ user, params, set }: any) => {
        console.log('[activities GET /:id] Fetching activity:', params.id);

        const where: any = { id: params.id, organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.userId = user.id;
        }

        const activity = await db.activity.findFirst({
          where,
          include: {
            contact: { select: { id: true, name: true, email: true, phone: true } },
            deal: { select: { id: true, name: true, value: true, stage: { select: { id: true, name: true } } } },
            account: { select: { id: true, name: true, website: true } },
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        if (!activity) {
          console.log('[activities GET /:id] Activity not found:', params.id);
          set.status = 404;
          return { error: 'Activity not found' };
        }

        console.log('[activities GET /:id] Activity found:', activity);
        return activity;
      })
      .post('/activities', async ({ user, body }: any) => {
        console.log('[activities POST] Creating activity:', body);

        const { type, subject, description, dealId, contactId, accountId, outcome, duration, occurredAt } = body;

        const activity = await db.activity.create({
          data: {
            type,
            subject,
            description,
            dealId,
            contactId,
            accountId,
            outcome,
            duration,
            occurredAt: occurredAt ? new Date(occurredAt) : new Date(),
            userId: user.id,
            organizationId: user.organizationId,
          },
          include: {
            contact: { select: { id: true, name: true } },
            deal: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
          },
        });

        console.log('[activities POST] Activity created:', activity);
        return activity;
      })
      .patch('/activities/:id', async ({ user, params, body, set }: any) => {
        console.log('[activities PATCH /:id] Updating activity:', params.id, body);

        const where: any = { id: params.id, organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.userId = user.id;
        }

        const existing = await db.activity.findFirst({ where });
        if (!existing) {
          console.log('[activities PATCH /:id] Activity not found:', params.id);
          set.status = 404;
          return { error: 'Activity not found' };
        }

        const { subject, description, outcome, duration, occurredAt } = body;

        const activity = await db.activity.update({
          where: { id: params.id },
          data: {
            ...(subject !== undefined && { subject }),
            ...(description !== undefined && { description }),
            ...(outcome !== undefined && { outcome }),
            ...(duration !== undefined && { duration }),
            ...(occurredAt !== undefined && { occurredAt: occurredAt ? new Date(occurredAt) : undefined }),
          },
          include: {
            contact: { select: { id: true, name: true } },
            deal: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
          },
        });

        console.log('[activities PATCH /:id] Activity updated:', activity);
        return activity;
      })
      .delete('/activities/:id', async ({ user, params, set }: any) => {
        console.log('[activities DELETE /:id] Deleting activity:', params.id);

        const where: any = { id: params.id, organizationId: user.organizationId };
        if (user.role === 'REP') {
          where.userId = user.id;
        }

        const existing = await db.activity.findFirst({ where });
        if (!existing) {
          console.log('[activities DELETE /:id] Activity not found:', params.id);
          set.status = 404;
          return { error: 'Activity not found' };
        }

        await db.activity.delete({ where: { id: params.id } });
        console.log('[activities DELETE /:id] Activity deleted successfully');
        return { message: 'Activity deleted successfully' };
      })
      // ==================== TEAM ACTIVITY ====================
      .get('/team-activity', async ({ user, query, set }: any) => {
        console.log('[team-activity GET] Fetching team activity');

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can access team activity' };
        }

        const { page = 1, limit = 20, userId, entityType, action, dateFrom, dateTo } = query;
        const where: any = { organizationId: user.organizationId };

        if (userId) where.userId = userId;
        if (entityType) where.entityType = entityType;
        if (action) where.action = action;
        if (dateFrom) where.createdAt = { ...where.createdAt, gte: new Date(dateFrom) };
        if (dateTo) where.createdAt = { ...where.createdAt, lte: new Date(dateTo) };

        const [data, total] = await Promise.all([
          db.auditLog.findMany({
            where,
            include: {
              user: { select: { id: true, name: true, avatarUrl: true } },
            },
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { createdAt: 'desc' },
          }),
          db.auditLog.count({ where }),
        ]);

        console.log('[team-activity GET] Found', total, 'activities');
        return { data, meta: { total, page: Number(page), limit: Number(limit) } };
      })
      .get('/team-activity/summary', async ({ user, query, set }: any) => {
        console.log('[team-activity GET /summary] Fetching activity summary');

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can access activity summary' };
        }

        const { period = 'week' } = query;
        const now = new Date();
        let startDate: Date;

        switch (period) {
          case 'day':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
          default:
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        }

        const activities = await db.auditLog.findMany({
          where: {
            organizationId: user.organizationId,
            createdAt: { gte: startDate },
          },
          include: {
            user: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
        });

        // Build byAction as array
        const byActionMap = activities.reduce((acc: any, a: any) => {
          acc[a.action] = (acc[a.action] || 0) + 1;
          return acc;
        }, {});
        const byAction = Object.entries(byActionMap).map(([action, count]) => ({ action, count }));

        // Build byEntityType as array
        const byEntityTypeMap = activities.reduce((acc: any, a: any) => {
          acc[a.entityType] = (acc[a.entityType] || 0) + 1;
          return acc;
        }, {});
        const byEntityType = Object.entries(byEntityTypeMap).map(([entityType, count]) => ({ entityType, count }));

        // Build byUser as array with user details
        const byUserMap = activities.reduce((acc: any, a: any) => {
          if (!acc[a.userId]) {
            acc[a.userId] = { user: a.user, count: 0 };
          }
          acc[a.userId].count += 1;
          return acc;
        }, {});
        const byUser = Object.values(byUserMap);

        const summary = {
          period,
          startDate,
          endDate: now,
          byAction,
          byEntityType,
          byUser,
        };

        console.log('[team-activity GET /summary] Summary:', summary);
        return summary;
      })
      .get('/team-activity/members', async ({ user, set }: any) => {
        console.log('[team-activity GET /members] Fetching team members');

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can access team members' };
        }

        const members = await db.user.findMany({
          where: { organizationId: user.organizationId, deletedAt: null },
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            role: true,
            teamId: true,
            team: { select: { id: true, name: true } },
          },
          orderBy: { name: 'asc' },
        });

        console.log('[team-activity GET /members] Found', members.length, 'members');
        return { data: members };
      })
      // ==================== ORGANIZATION ====================
      .get('/organization', async ({ user }: any) => {
        console.log('[organization GET] Fetching organization');

        const organization = await db.organization.findUnique({
          where: { id: user.organizationId },
          include: {
            _count: {
              select: {
                users: true,
                teams: true,
              },
            },
          },
        });

        if (!organization) {
          console.log('[organization GET] Organization not found:', user.organizationId);
          return { error: 'Organization not found' };
        }

        console.log('[organization GET] Organization found:', organization);
        return organization;
      })
      .patch('/organization', async ({ user, body, set }: any) => {
        console.log('[organization PATCH] Updating organization:', body);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can update organization' };
        }

        const { name, timezone, currency, dateFormat, logoUrl } = body;

        const organization = await db.organization.update({
          where: { id: user.organizationId },
          data: {
            ...(name !== undefined && { name }),
            ...(timezone !== undefined && { timezone }),
            ...(currency !== undefined && { currency }),
            ...(dateFormat !== undefined && { dateFormat }),
            ...(logoUrl !== undefined && { logoUrl }),
          },
        });

        console.log('[organization PATCH] Organization updated:', organization);
        return organization;
      })
      // ==================== TEAMS ====================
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
      .get('/teams/:id', async ({ user, params, set }: any) => {
        console.log('[teams GET /:id] Fetching team:', params.id);

        const team = await db.team.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: {
            manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
            members: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
        });

        if (!team) {
          console.log('[teams GET /:id] Team not found:', params.id);
          set.status = 404;
          return { error: 'Team not found' };
        }

        console.log('[teams GET /:id] Team found:', team);
        return team;
      })
      .post('/teams', async ({ user, body, set }: any) => {
        console.log('[teams POST] Creating team:', body);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can create teams' };
        }

        const { name, managerId } = body;

        // Verify manager exists and belongs to org
        const manager = await db.user.findFirst({
          where: { id: managerId, organizationId: user.organizationId },
        });

        if (!manager) {
          console.log('[teams POST] Manager not found:', managerId);
          return { error: 'Manager not found in your organization' };
        }

        const team = await db.team.create({
          data: {
            name,
            managerId,
            organizationId: user.organizationId,
          },
          include: {
            manager: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        console.log('[teams POST] Team created:', team);
        return team;
      })
      .patch('/teams/:id', async ({ user, params, body, set }: any) => {
        console.log('[teams PATCH /:id] Updating team:', params.id, body);

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can update teams' };
        }

        const team = await db.team.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!team) {
          console.log('[teams PATCH /:id] Team not found:', params.id);
          set.status = 404;
          return { error: 'Team not found' };
        }

        // Managers can only update their own team
        if (user.role === 'MANAGER' && user.teamId !== params.id) {
          set.status = 403;
          return { error: 'You can only update your own team' };
        }

        const { name, managerId } = body;

        const updated = await db.team.update({
          where: { id: params.id },
          data: {
            ...(name !== undefined && { name }),
            ...(managerId !== undefined && { managerId }),
          },
          include: {
            manager: { select: { id: true, name: true, avatarUrl: true } },
          },
        });

        console.log('[teams PATCH /:id] Team updated:', updated);
        return updated;
      })
      .delete('/teams/:id', async ({ user, params, set }: any) => {
        console.log('[teams DELETE /:id] Deleting team:', params.id);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can delete teams' };
        }

        const team = await db.team.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: { members: true },
        });

        if (!team) {
          console.log('[teams DELETE /:id] Team not found:', params.id);
          set.status = 404;
          return { error: 'Team not found' };
        }

        if (team.members.length > 0) {
          return { error: 'Cannot delete team with members. Please reassign members first.' };
        }

        await db.team.delete({ where: { id: params.id } });
        console.log('[teams DELETE /:id] Team deleted successfully');
        return { message: 'Team deleted successfully' };
      })
      .post('/teams/:id/members', async ({ user, params, body, set }: any) => {
        console.log('[teams POST /:id/members] Adding member to team:', params.id);

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can add members' };
        }

        const team = await db.team.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!team) {
          console.log('[teams POST /:id/members] Team not found:', params.id);
          set.status = 404;
          return { error: 'Team not found' };
        }

        const { userId } = body;

        const userMember = await db.user.findFirst({
          where: { id: userId, organizationId: user.organizationId },
        });

        if (!userMember) {
          return { error: 'User not found in your organization' };
        }

        const updated = await db.user.update({
          where: { id: userId },
          data: { teamId: params.id },
          select: { id: true, name: true, email: true, avatarUrl: true },
        });

        console.log('[teams POST /:id/members] Member added:', updated);
        return updated;
      })
      .delete('/teams/:id/members/:userId', async ({ user, params, set }: any) => {
        console.log('[teams DELETE /:id/members/:userId] Removing member from team:', params.userId);

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can remove members' };
        }

        const team = await db.team.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!team) {
          console.log('[teams DELETE /:id/members/:userId] Team not found:', params.id);
          set.status = 404;
          return { error: 'Team not found' };
        }

        const userMember = await db.user.findFirst({
          where: { id: params.userId, organizationId: user.organizationId },
        });

        if (!userMember) {
          set.status = 404;
          return { error: 'User not found' };
        }

        await db.user.update({
          where: { id: params.userId },
          data: { teamId: null },
        });

        console.log('[teams DELETE /:id/members/:userId] Member removed successfully');
        return { message: 'Member removed successfully' };
      })
      // ==================== USERS ====================
      .get('/users', async ({ user, set }: any) => {
        console.log('[users GET] Fetching users');

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can list users' };
        }

        const users = await db.user.findMany({
          where: { organizationId: user.organizationId, deletedAt: null },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            avatarUrl: true,
            teamId: true,
            team: { select: { id: true, name: true } },
            customRoleId: true,
            customRole: { select: { id: true, name: true, isDefault: true } },
            isOwner: true,
            createdAt: true,
          },
          orderBy: { name: 'asc' },
        });

        console.log('[users GET] Found', users.length, 'users');
        return { data: users };
      })
      .post('/users', async ({ user, body, set }: any) => {
        console.log('[users POST] Creating user:', body);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can create users' };
        }

        const { email, name, password, customRoleId, teamId } = body;

        // Check if user already exists
        const existing = await db.user.findFirst({
          where: { email },
        });

        if (existing) {
          return { error: 'A user with this email already exists' };
        }

        // Hash password
        const hasher = await import('bcryptjs');
        const passwordHash = await hasher.default.hash(password, 10);

        const newUser = await db.user.create({
          data: {
            email,
            name,
            passwordHash,
            customRoleId,
            teamId,
            organizationId: user.organizationId,
            role: 'REP',
          },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            avatarUrl: true,
            teamId: true,
            customRoleId: true,
            createdAt: true,
          },
        });

        console.log('[users POST] User created:', newUser);
        return newUser;
      })
      .patch('/users/:id/role', async ({ user, params, body, set }: any) => {
        console.log('[users PATCH /:id/role] Updating user role:', params.id);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can update user roles' };
        }

        const targetUser = await db.user.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!targetUser) {
          console.log('[users PATCH /:id/role] User not found:', params.id);
          set.status = 404;
          return { error: 'User not found' };
        }

        if (targetUser.id === user.id) {
          return { error: 'You cannot change your own role' };
        }

        const { customRoleId } = body;

        const updated = await db.user.update({
          where: { id: params.id },
          data: {
            customRoleId,
            role: 'REP',
          },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            customRoleId: true,
          },
        });

        console.log('[users PATCH /:id/role] Role updated:', updated);
        return updated;
      })
      .delete('/users/:id', async ({ user, params, set }: any) => {
        console.log('[users DELETE /:id] Deleting user:', params.id);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can delete users' };
        }

        const targetUser = await db.user.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!targetUser) {
          console.log('[users DELETE /:id] User not found:', params.id);
          set.status = 404;
          return { error: 'User not found' };
        }

        if (targetUser.id === user.id) {
          return { error: 'You cannot delete your own account' };
        }

        // Soft delete
        await db.user.update({
          where: { id: params.id },
          data: { deletedAt: new Date() },
        });

        console.log('[users DELETE /:id] User deleted successfully');
        return { message: 'User deleted successfully' };
      })
      // ==================== INVITATIONS ====================
      .get('/invitations', async ({ user, set }: any) => {
        console.log('[invitations GET] Fetching invitations');

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can list invitations' };
        }

        const invitations = await db.invitation.findMany({
          where: {
            organizationId: user.organizationId,
            status: 'PENDING',
          },
          orderBy: { createdAt: 'desc' },
        });

        console.log('[invitations GET] Found', invitations.length, 'invitations');
        return { data: invitations };
      })
      .post('/invitations', async ({ user, body, set }: any) => {
        console.log('[invitations POST] Creating invitation:', body);

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can create invitations' };
        }

        const { email, customRoleId, teamId } = body;

        // Check if user already exists
        const existingUser = await db.user.findFirst({
          where: { email },
        });

        if (existingUser) {
          return { error: 'A user with this email already exists' };
        }

        // Check for pending invitation
        const existingInvitation = await db.invitation.findFirst({
          where: {
            email,
            organizationId: user.organizationId,
            status: 'PENDING',
          },
        });

        if (existingInvitation) {
          return { error: 'A pending invitation for this email already exists' };
        }

        // Generate token
        const crypto = await import('crypto');
        const token = crypto.randomBytes(32).toString('hex');

        const invitation = await db.invitation.create({
          data: {
            email,
            token,
            customRoleId,
            teamId,
            organizationId: user.organizationId,
            role: 'REP',
            invitedById: user.id,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
          },
        });

        console.log('[invitations POST] Invitation created:', invitation);
        // TODO: Send email with invitation link
        return invitation;
      })
      .delete('/invitations/:id', async ({ user, params, set }: any) => {
        console.log('[invitations DELETE /:id] Revoking invitation:', params.id);

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can revoke invitations' };
        }

        const invitation = await db.invitation.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!invitation) {
          console.log('[invitations DELETE /:id] Invitation not found:', params.id);
          set.status = 404;
          return { error: 'Invitation not found' };
        }

        await db.invitation.delete({ where: { id: params.id } });
        console.log('[invitations DELETE /:id] Invitation revoked successfully');
        return { message: 'Invitation revoked successfully' };
      })
      .get('/tags', async ({ user }: any) => {
        const tags = await db.tag.findMany({
          where: { organizationId: user.organizationId },
          orderBy: { name: 'asc' },
        });
        return { data: tags };
      })
      .get('/tags/:id', async ({ user, params, set }: any) => {
        console.log('[tags GET /:id] Fetching tag:', params.id);

        const tag = await db.tag.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!tag) {
          console.log('[tags GET /:id] Tag not found:', params.id);
          set.status = 404;
          return { error: 'Tag not found' };
        }

        console.log('[tags GET /:id] Tag found:', tag);
        return tag;
      })
      .post('/tags', async ({ user, body }: any) => {
        console.log('[tags POST] Creating tag:', body);

        const { name, color = '#6b7280' } = body;

        // Check for duplicate name
        const existing = await db.tag.findFirst({
          where: { name, organizationId: user.organizationId },
        });

        if (existing) {
          console.log('[tags POST] Tag with this name already exists:', name);
          return { error: 'A tag with this name already exists' };
        }

        const tag = await db.tag.create({
          data: {
            name,
            color,
            organizationId: user.organizationId,
          },
        });

        console.log('[tags POST] Tag created:', tag);
        return tag;
      })
      .patch('/tags/:id', async ({ user, params, body, set }: any) => {
        console.log('[tags PATCH /:id] Updating tag:', params.id, body);

        const existing = await db.tag.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!existing) {
          console.log('[tags PATCH /:id] Tag not found:', params.id);
          set.status = 404;
          return { error: 'Tag not found' };
        }

        const { name, color } = body;

        // Check for duplicate name if name is being changed
        if (name && name !== existing.name) {
          const duplicate = await db.tag.findFirst({
            where: {
              name,
              organizationId: user.organizationId,
              id: { not: params.id },
            },
          });

          if (duplicate) {
            return { error: 'A tag with this name already exists' };
          }
        }

        const tag = await db.tag.update({
          where: { id: params.id },
          data: {
            ...(name !== undefined && { name }),
            ...(color !== undefined && { color }),
          },
        });

        console.log('[tags PATCH /:id] Tag updated:', tag);
        return tag;
      })
      .delete('/tags/:id', async ({ user, params, set }: any) => {
        console.log('[tags DELETE /:id] Deleting tag:', params.id);

        const existing = await db.tag.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!existing) {
          console.log('[tags DELETE /:id] Tag not found:', params.id);
          set.status = 404;
          return { error: 'Tag not found' };
        }

        await db.tag.delete({ where: { id: params.id } });
        console.log('[tags DELETE /:id] Tag deleted successfully');
        return { message: 'Tag deleted successfully' };
      })
      .get('/roles', async ({ user }: any) => {
        const roles = await db.role.findMany({
          where: { organizationId: user.organizationId },
          include: { 
            permissions: true,
            _count: { select: { users: true } },
          },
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
      .get('/roles/:id', async ({ user, params, set }: any) => {
        console.log('[roles GET /:id] Fetching role:', params.id);

        const role = await db.role.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: { permissions: true },
        });

        if (!role) {
          console.log('[roles GET /:id] Role not found:', params.id);
          set.status = 404;
          return { error: 'Role not found' };
        }

        console.log('[roles GET /:id] Role found:', role);
        return role;
      })
      .post('/roles', async ({ user, body, set }: any) => {
        console.log('[roles POST] Creating role:', body);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can create roles' };
        }

        const { name, description, permissions } = body;

        // Check for duplicate name
        const existing = await db.role.findFirst({
          where: { name, organizationId: user.organizationId },
        });

        if (existing) {
          return { error: 'A role with this name already exists' };
        }

        const role = await db.role.create({
          data: {
            name,
            description,
            organizationId: user.organizationId,
            permissions: {
              create: (permissions || []).map((p: { permission: string; scope: string }) => ({
                permission: p.permission,
                scope: p.scope || 'own',
              })),
            },
          },
          include: { permissions: true },
        });

        console.log('[roles POST] Role created:', role);
        return role;
      })
      .patch('/roles/:id', async ({ user, params, body, set }: any) => {
        console.log('[roles PATCH /:id] Updating role:', params.id, body);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can update roles' };
        }

        const role = await db.role.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!role) {
          console.log('[roles PATCH /:id] Role not found:', params.id);
          set.status = 404;
          return { error: 'Role not found' };
        }

        const { name, description, permissions } = body;

        // Update role
        const updated = await db.role.update({
          where: { id: params.id },
          data: {
            ...(name !== undefined && { name }),
            ...(description !== undefined && { description }),
          },
          include: { permissions: true },
        });

        // Update permissions if provided
        if (permissions !== undefined) {
          // Delete existing permissions
          await db.rolePermission.deleteMany({
            where: { roleId: params.id },
          });

          // Create new permissions
          if (permissions.length > 0) {
            await db.rolePermission.createMany({
              data: permissions.map((p: { permission: string; scope: string }) => ({
                roleId: params.id,
                permission: p.permission,
                scope: p.scope || 'own',
              })),
            });
          }

          // Fetch updated role
          const withPermissions = await db.role.findUnique({
            where: { id: params.id },
            include: { permissions: true },
          });

          console.log('[roles PATCH /:id] Role updated:', withPermissions);
          return withPermissions;
        }

        console.log('[roles PATCH /:id] Role updated:', updated);
        return updated;
      })
      .delete('/roles/:id', async ({ user, params, set }: any) => {
        console.log('[roles DELETE /:id] Deleting role:', params.id);

        if (user.role !== 'ADMIN') {
          set.status = 403;
          return { error: 'Only admins can delete roles' };
        }

        const role = await db.role.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: { _count: { select: { users: true } } },
        });

        if (!role) {
          console.log('[roles DELETE /:id] Role not found:', params.id);
          set.status = 404;
          return { error: 'Role not found' };
        }

        if (role._count.users > 0) {
          return { error: 'Cannot delete role with assigned users. Please reassign users first.' };
        }

        await db.role.delete({ where: { id: params.id } });
        console.log('[roles DELETE /:id] Role deleted successfully');
        return { message: 'Role deleted successfully' };
      })
      .get('/notifications', async ({ user }: any) => {
        const notifications = await db.notification.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });
        return { data: notifications };
      })
      .get('/notifications/count', async ({ user }: any) => {
        console.log('[notifications GET /count] Fetching unread count');

        const count = await db.notification.count({
          where: { userId: user.id, readAt: null },
        });

        console.log('[notifications GET /count] Unread count:', count);
        return { count };
      })
      .patch('/notifications/:id/read', async ({ user, params, set }: any) => {
        console.log('[notifications PATCH /:id/read] Marking as read:', params.id);

        const notification = await db.notification.findFirst({
          where: { id: params.id, userId: user.id },
        });

        if (!notification) {
          console.log('[notifications PATCH /:id/read] Notification not found:', params.id);
          set.status = 404;
          return { error: 'Notification not found' };
        }

        const updated = await db.notification.update({
          where: { id: params.id },
          data: { readAt: new Date() },
        });

        console.log('[notifications PATCH /:id/read] Marked as read:', updated);
        return updated;
      })
      .post('/notifications/read-all', async ({ user }: any) => {
        console.log('[notifications POST /read-all] Marking all as read');

        const result = await db.notification.updateMany({
          where: { userId: user.id, readAt: null },
          data: { readAt: new Date() },
        });

        console.log('[notifications POST /read-all] Marked', result.count, 'notifications as read');
        return { count: result.count };
      })
      .delete('/notifications/:id', async ({ user, params, set }: any) => {
        console.log('[notifications DELETE /:id] Deleting notification:', params.id);

        const notification = await db.notification.findFirst({
          where: { id: params.id, userId: user.id },
        });

        if (!notification) {
          console.log('[notifications DELETE /:id] Notification not found:', params.id);
          set.status = 404;
          return { error: 'Notification not found' };
        }

        await db.notification.delete({ where: { id: params.id } });
        console.log('[notifications DELETE /:id] Notification deleted successfully');
        return { message: 'Notification deleted successfully' };
      })
      .delete('/notifications', async ({ user }: any) => {
        console.log('[notifications DELETE] Deleting all notifications');

        const result = await db.notification.deleteMany({
          where: { userId: user.id },
        });

        console.log('[notifications DELETE] Deleted', result.count, 'notifications');
        return { count: result.count, message: 'All notifications deleted successfully' };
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
      .post('/playbooks/:id/clone', async ({ user, params, body, set }: any) => {
        console.log('[playbooks POST /:id/clone] Cloning playbook:', params.id);

        const playbook = await db.playbook.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
          include: {
            stageConfigs: {
              include: { steps: true },
              orderBy: { order: 'asc' },
            },
          },
        });

        if (!playbook) {
          console.log('[playbooks POST /:id/clone] Playbook not found:', params.id);
          set.status = 404;
          return { error: 'Playbook not found' };
        }

        const { name } = body;

        // Clone playbook with all stage configs and steps
        const cloned = await db.playbook.create({
          data: {
            name: name || `${playbook.name} (Copy)`,
            description: playbook.description,
            organizationId: user.organizationId,
            isActive: playbook.isActive,
            createdById: user.id,
            stageConfigs: {
              create: playbook.stageConfigs.map((config: any) => ({
                dealStageId: config.dealStageId,
                order: config.order,
                steps: {
                  create: config.steps.map((step: any) => ({
                    taskTemplateId: step.taskTemplateId,
                    order: step.order,
                    dueOffsetMinutes: step.dueOffsetMinutes,
                    relativeTo: step.relativeTo || 'STAGE_ENTRY',
                  })),
                },
              })),
            },
          },
          include: {
            stageConfigs: {
              include: { steps: true },
              orderBy: { order: 'asc' },
            },
          },
        });

        console.log('[playbooks POST /:id/clone] Playbook cloned:', cloned);
        return cloned;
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
      .get('/escalation-policies/default', async ({ user }: any) => {
        console.log('[escalation-policies GET /default] Fetching default policy');

        const policy = await db.escalationPolicy.findFirst({
          where: { organizationId: user.organizationId, isDefault: true },
        });

        if (!policy) {
          console.log('[escalation-policies GET /default] No default policy found');
          return { error: 'No default escalation policy found' };
        }

        console.log('[escalation-policies GET /default] Default policy found:', policy);
        return policy;
      })
      .patch('/escalation-policies/:id/set-default', async ({ user, params, set }: any) => {
        console.log('[escalation-policies PATCH /:id/set-default] Setting as default:', params.id);

        const policy = await db.escalationPolicy.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!policy) {
          console.log('[escalation-policies PATCH /:id/set-default] Policy not found:', params.id);
          set.status = 404;
          return { error: 'Escalation policy not found' };
        }

        // Remove default from all policies
        await db.escalationPolicy.updateMany({
          where: { organizationId: user.organizationId, isDefault: true },
          data: { isDefault: false },
        });

        // Set as default
        const updated = await db.escalationPolicy.update({
          where: { id: params.id },
          data: { isDefault: true },
        });

        console.log('[escalation-policies PATCH /:id/set-default] Policy set as default:', updated);
        return updated;
      })
      .post('/escalation-policies/:id/clone', async ({ user, params, body, set }: any) => {
        console.log('[escalation-policies POST /:id/clone] Cloning policy:', params.id);

        const policy = await db.escalationPolicy.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!policy) {
          console.log('[escalation-policies POST /:id/clone] Policy not found:', params.id);
          set.status = 404;
          return { error: 'Escalation policy not found' };
        }

        const { name } = body;

        const cloned = await db.escalationPolicy.create({
          data: {
            name: name || `${policy.name} (Copy)`,
            organizationId: user.organizationId,
            thresholds: policy.thresholds,
            isDefault: false,
          },
        });

        console.log('[escalation-policies POST /:id/clone] Policy cloned:', cloned);
        return cloned;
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
      .get('/task-templates/:id', async ({ user, params, set }: any) => {
        console.log('[task-templates GET /:id] Fetching template:', params.id);

        const template = await db.taskTemplate.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!template) {
          console.log('[task-templates GET /:id] Template not found:', params.id);
          set.status = 404;
          return { error: 'Task template not found' };
        }

        console.log('[task-templates GET /:id] Template found:', template);
        return template;
      })
      .patch('/task-templates/:id', async ({ user, params, body, set }: any) => {
        console.log('[task-templates PATCH /:id] Updating template:', params.id);

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can update templates' };
        }

        const template = await db.taskTemplate.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!template) {
          console.log('[task-templates PATCH /:id] Template not found:', params.id);
          set.status = 404;
          return { error: 'Task template not found' };
        }

        const { title, description, defaultPriority, defaultDuration } = body;

        const updated = await db.taskTemplate.update({
          where: { id: params.id },
          data: {
            ...(title !== undefined && { title }),
            ...(description !== undefined && { description }),
            ...(defaultPriority !== undefined && { defaultPriority }),
            ...(defaultDuration !== undefined && { defaultDuration }),
          },
        });

        console.log('[task-templates PATCH /:id] Template updated:', updated);
        return updated;
      })
      .delete('/task-templates/:id', async ({ user, params, set }: any) => {
        console.log('[task-templates DELETE /:id] Deleting template:', params.id);

        if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
          set.status = 403;
          return { error: 'Only admins and managers can delete templates' };
        }

        const template = await db.taskTemplate.findFirst({
          where: { id: params.id, organizationId: user.organizationId },
        });

        if (!template) {
          console.log('[task-templates DELETE /:id] Template not found:', params.id);
          set.status = 404;
          return { error: 'Task template not found' };
        }

        await db.taskTemplate.delete({ where: { id: params.id } });
        console.log('[task-templates DELETE /:id] Template deleted successfully');
        return { message: 'Task template deleted successfully' };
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
