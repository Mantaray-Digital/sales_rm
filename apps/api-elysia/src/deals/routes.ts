import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

const CreateDealSchema = t.Object({
  name: t.String({ minLength: 1 }),
  value: t.Optional(t.Number()),
  stageId: t.String(),
  contactId: t.Optional(t.String()),
  accountId: t.Optional(t.String()),
  expectedCloseDate: t.Optional(t.String()),
  probability: t.Optional(t.Number()),
  notes: t.Optional(t.String()),
});

const UpdateDealSchema = t.Partial(CreateDealSchema);

const MoveDealSchema = t.Object({
  stageId: t.String(),
  position: t.Optional(t.Number()),
});

const CloseDealSchema = t.Object({
  status: t.Union([t.Literal('WON'), t.Literal('LOST')]),
  reasonId: t.Optional(t.String()),
  notes: t.Optional(t.String()),
});

async function buildWhereClause(organizationId: string, role: string, userId: string) {
  const baseWhere: any = { organizationId };

  if (role === 'REP') {
    baseWhere.ownerId = userId;
  } else if (role === 'MANAGER') {
    const teams = await db.team.findMany({
      where: { organizationId, managerId: userId },
      include: { members: { select: { id: true } } },
    });
    const teamMemberIds = teams.flatMap((team) => team.members.map((m) => m.id));
    baseWhere.ownerId = { in: [...teamMemberIds, userId] };
  }

  return baseWhere;
}

export const dealRoutes = new Elysia({ prefix: '/deals' })
  .use(authPlugin)

  .get('/', async ({ user, query, set }) => {
    try {
      const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc', search, status, closed, stageId, ownerId } = query;

      console.log('[deals GET /] Query params:', { page, limit, sortBy, sortOrder, search, status, closed, stageId, ownerId });
      console.log('[deals GET /] User:', { id: user.id, organizationId: user.organizationId, role: user.role });

      const where = await buildWhereClause(user.organizationId, user.role, user.id);

      if (search) {
        where.OR = [{ name: { contains: search, mode: 'insensitive' } }];
      }

      // Handle closed=true parameter (gets both WON and LOST deals)
      if (closed === 'true') {
        where.status = { in: ['WON', 'LOST'] };
        console.log('[deals GET /] Closed filter applied, status:', where.status);
      } else if (status) {
        // Handle single status or comma-separated status values
        if (status.includes(',')) {
          const statuses = status.split(',').map((s: string) => s.trim());
          where.status = { in: statuses };
        } else {
          where.status = status;
        }
        console.log('[deals GET /] Status filter:', where.status);
      }

      if (stageId) where.stageId = stageId;
      if (ownerId) where.ownerId = ownerId;

      console.log('[deals GET /] Final where clause:', JSON.stringify(where, null, 2));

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

      console.log('[deals GET /] Found', data.length, 'deals, total:', total);

      return {
        data,
        meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) },
      };
    } catch (error: any) {
      console.error('[deals GET /] ERROR:', error.message);
      console.error('[deals GET /] Stack:', error.stack);
      set.status = 500;
      return { error: 'Internal server error', message: error.message };
    }
  })

  .get('/pipeline', async ({ user }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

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
          orderBy: { position: 'asc' },
        },
      },
    });

    return stages;
  })

  .get('/won-reasons', async ({ user }) => {
    const reasons = await db.dealReason.findMany({
      where: { organizationId: user.organizationId, type: 'WON' },
      orderBy: { name: 'asc' },
    });
    // Return in standardized format: { data: [...] }
    return { data: reasons };
  })

  .get('/lost-reasons', async ({ user }) => {
    const reasons = await db.dealReason.findMany({
      where: { organizationId: user.organizationId, type: 'LOST' },
      orderBy: { name: 'asc' },
    });
    // Return in standardized format: { data: [...] }
    return { data: reasons };
  })

  // CRUD for won reasons
  .post('/won-reasons', async ({ user, body }) => {
    const { name, category } = body as { name: string; category?: string };
    const reason = await db.dealReason.create({
      data: {
        name,
        category,
        type: 'WON',
        organizationId: user.organizationId,
      },
    });
    return reason;
  })

  .patch('/won-reasons/:id', async ({ user, params, body, set }) => {
    const existing = await db.dealReason.findFirst({
      where: { id: params.id, organizationId: user.organizationId, type: 'WON' },
    });
    if (!existing) {
      set.status = 404;
      throw new Error('Won reason not found');
    }
    const reason = await db.dealReason.update({
      where: { id: params.id },
      data: body as { name?: string; category?: string },
    });
    return reason;
  })

  .delete('/won-reasons/:id', async ({ user, params, set }) => {
    const existing = await db.dealReason.findFirst({
      where: { id: params.id, organizationId: user.organizationId, type: 'WON' },
    });
    if (!existing) {
      set.status = 404;
      throw new Error('Won reason not found');
    }
    await db.dealReason.delete({ where: { id: params.id } });
    return { message: 'Won reason deleted successfully' };
  })

  // CRUD for lost reasons
  .post('/lost-reasons', async ({ user, body }) => {
    const { name, category } = body as { name: string; category?: string };
    const reason = await db.dealReason.create({
      data: {
        name,
        category,
        type: 'LOST',
        organizationId: user.organizationId,
      },
    });
    return reason;
  })

  .patch('/lost-reasons/:id', async ({ user, params, body, set }) => {
    const existing = await db.dealReason.findFirst({
      where: { id: params.id, organizationId: user.organizationId, type: 'LOST' },
    });
    if (!existing) {
      set.status = 404;
      throw new Error('Lost reason not found');
    }
    const reason = await db.dealReason.update({
      where: { id: params.id },
      data: body as { name?: string; category?: string },
    });
    return reason;
  })

  .delete('/lost-reasons/:id', async ({ user, params, set }) => {
    const existing = await db.dealReason.findFirst({
      where: { id: params.id, organizationId: user.organizationId, type: 'LOST' },
    });
    if (!existing) {
      set.status = 404;
      throw new Error('Lost reason not found');
    }
    await db.dealReason.delete({ where: { id: params.id } });
    return { message: 'Lost reason deleted successfully' };
  })

  .get('/:id', async ({ user, params, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const deal = await db.deal.findFirst({
      where: { ...where, id: params.id },
      include: {
        stage: true,
        contact: { select: { id: true, name: true, email: true, phone: true } },
        account: { select: { id: true, name: true } },
        owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
        reason: true,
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

  .post('/', async ({ user, body, set }) => {
    const dealData = body as any;

    // Get the stage to use its probability as default
    const stage = await db.dealStage.findFirst({
      where: { id: dealData.stageId, organizationId: user.organizationId },
    });

    if (!stage) {
      set.status = 400;
      throw new Error('Invalid stage');
    }

    const deal = await db.deal.create({
      data: {
        name: dealData.name,
        value: dealData.value,
        stageId: dealData.stageId,
        contactId: dealData.contactId,
        accountId: dealData.accountId,
        expectedCloseDate: dealData.expectedCloseDate ? new Date(dealData.expectedCloseDate) : null,
        priority: dealData.priority,
        temperature: dealData.temperature,
        notes: dealData.notes,
        probability: dealData.probability ?? stage.probability, // Use stage probability as default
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
  }, { body: CreateDealSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.deal.findFirst({ where: { ...where, id: params.id } });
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
  }, { body: UpdateDealSchema })

  .patch('/:id/move', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.deal.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Deal not found');
    }

    const deal = await db.deal.update({
      where: { id: params.id },
      data: { stageId: body.stageId, position: body.position, updatedBy: user.id },
      include: {
        stage: { select: { id: true, name: true, color: true } },
      },
    });

    return deal;
  }, { body: MoveDealSchema })

  .post('/:id/close', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.deal.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Deal not found');
    }

    const deal = await db.deal.update({
      where: { id: params.id },
      data: {
        status: body.status,
        reasonId: body.reasonId,
        closedAt: new Date(),
        updatedBy: user.id,
      },
      include: {
        stage: { select: { id: true, name: true, color: true } },
        reason: true,
      },
    });

    return deal;
  }, { body: CloseDealSchema })

  .post('/:id/reopen', async ({ user, params, body, set }) => {
    const { stageId } = body as { stageId: string };
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.deal.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Deal not found');
    }

    const deal = await db.deal.update({
      where: { id: params.id },
      data: {
        status: 'OPEN',
        stageId,
        reasonId: null,
        closedAt: null,
        updatedBy: user.id,
      },
      include: {
        stage: { select: { id: true, name: true, color: true } },
      },
    });

    return deal;
  }, { body: t.Object({ stageId: t.String() }) })

  .delete('/:id', async ({ user, params, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.deal.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Deal not found');
    }

    await db.deal.update({
      where: { id: params.id },
      data: { deletedAt: new Date(), updatedBy: user.id },
    });

    return { message: 'Deal deleted successfully' };
  });
