import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

const CreateActivitySchema = t.Object({
  type: t.String(),
  subject: t.String({ minLength: 1 }),
  description: t.String(),
  contactId: t.Optional(t.String()),
  accountId: t.Optional(t.String()),
  dealId: t.Optional(t.String()),
  occurredAt: t.Optional(t.String()),
  duration: t.Optional(t.Number()),
  outcome: t.Optional(t.String()),
});

const UpdateActivitySchema = t.Partial(CreateActivitySchema);

export const activityRoutes = new Elysia({ prefix: '/activities' })
  .use(authPlugin)

  .get('/', async ({ user, query }) => {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc', type, contactId, accountId, dealId } = query;

    const where: any = { organizationId: user.organizationId };
    if (type) where.type = type;
    if (contactId) where.contactId = contactId;
    if (accountId) where.accountId = accountId;
    if (dealId) where.dealId = dealId;

    const [data, total] = await Promise.all([
      db.activity.findMany({
        where,
        include: {
          contact: { select: { id: true, name: true } },
          account: { select: { id: true, name: true } },
          deal: { select: { id: true, name: true } },
          user: { select: { id: true, name: true, avatarUrl: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { [sortBy as string]: sortOrder },
      }),
      db.activity.count({ where }),
    ]);

    return {
      data,
      meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) },
    };
  })

  // Team activity feed - recent activities from all team members
  .get('/team', async ({ user, query }) => {
    const { limit = 20 } = query;

    // Get recent activities from the organization
    const activities = await db.activity.findMany({
      where: { organizationId: user.organizationId },
      include: {
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
    });

    return activities;
  })

  .get('/deal/:dealId', async ({ user, params, query }) => {
    const { limit = 50 } = query;
    const activities = await db.activity.findMany({
      where: {
        organizationId: user.organizationId,
        dealId: params.dealId,
      },
      include: {
        contact: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { occurredAt: 'desc' },
      take: Number(limit),
    });

    return { data: activities };
  })

  .get('/:id', async ({ user, params, set }) => {
    const activity = await db.activity.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: {
        contact: { select: { id: true, name: true, email: true, phone: true } },
        account: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true, value: true } },
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    if (!activity) {
      set.status = 404;
      throw new Error('Activity not found');
    }

    return activity;
  })

  .post('/', async ({ user, body }) => {
    const { occurredAt, ...rest } = body as any;
    const activity = await db.activity.create({
      data: {
        ...rest,
        organizationId: user.organizationId,
        userId: user.id,
        occurredAt: occurredAt ? new Date(occurredAt) : new Date(),
      },
      include: {
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return activity;
  }, { body: CreateActivitySchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const existing = await db.activity.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Activity not found');
    }

    const { occurredAt, ...rest } = body as any;
    const activity = await db.activity.update({
      where: { id: params.id },
      data: {
        ...rest,
        ...(occurredAt && { occurredAt: new Date(occurredAt) }),
        editedAt: new Date(),
      },
      include: {
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return activity;
  }, { body: UpdateActivitySchema })

  .delete('/:id', async ({ user, params, set }) => {
    const existing = await db.activity.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Activity not found');
    }

    await db.activity.delete({ where: { id: params.id } });

    return { message: 'Activity deleted successfully' };
  });
