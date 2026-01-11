import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

const CreateTaskSchema = t.Object({
  title: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  dueDate: t.Optional(t.String()),
  priority: t.Optional(t.Union([t.Literal('LOW'), t.Literal('MEDIUM'), t.Literal('HIGH')])),
  status: t.Optional(t.Union([t.Literal('TODO'), t.Literal('IN_PROGRESS'), t.Literal('COMPLETED')])),
  assigneeId: t.Optional(t.String()),
  contactId: t.Optional(t.String()),
  accountId: t.Optional(t.String()),
  dealId: t.Optional(t.String()),
});

const UpdateTaskSchema = t.Partial(CreateTaskSchema);

export const taskRoutes = new Elysia({ prefix: '/tasks' })
  .use(authPlugin)

  .get('/', async ({ user, query }) => {
    const { page = 1, limit = 20, sortBy = 'dueDate', sortOrder = 'asc', status, priority, assigneeId, contactId, dealId } = query;

    const where: any = { organizationId: user.organizationId };
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;
    if (contactId) where.contactId = contactId;
    if (dealId) where.dealId = dealId;

    const [data, total] = await Promise.all([
      db.task.findMany({
        where,
        include: {
          assignee: { select: { id: true, name: true, avatarUrl: true } },
          contact: { select: { id: true, name: true } },
          account: { select: { id: true, name: true } },
          deal: { select: { id: true, name: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { [sortBy as string]: sortOrder },
      }),
      db.task.count({ where }),
    ]);

    return {
      data,
      meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) },
    };
  })

  .get('/my', async ({ user, query }) => {
    const { status, priority } = query;

    const where: any = {
      organizationId: user.organizationId,
      assigneeId: user.id,
      OR: [{ snoozedUntil: null }, { snoozedUntil: { lte: new Date() } }],
    };
    if (status) where.status = status;
    if (priority) where.priority = priority;

    const tasks = await db.task.findMany({
      where,
      include: {
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }],
    });

    return tasks;
  })

  .get('/:id', async ({ user, params, set }) => {
    const task = await db.task.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
        contact: { select: { id: true, name: true, email: true } },
        account: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true, value: true } },
        template: { select: { id: true, title: true } },
      },
    });

    if (!task) {
      set.status = 404;
      throw new Error('Task not found');
    }

    return task;
  })

  .post('/', async ({ user, body }) => {
    const task = await db.task.create({
      data: {
        ...body,
        organizationId: user.organizationId,
        assigneeId: body.assigneeId || user.id,
        createdBy: user.id,
        updatedBy: user.id,
      },
      include: {
        assignee: { select: { id: true, name: true, avatarUrl: true } },
        contact: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
      },
    });

    return task;
  }, { body: CreateTaskSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const existing = await db.task.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Task not found');
    }

    const task = await db.task.update({
      where: { id: params.id },
      data: { ...body, updatedBy: user.id },
      include: {
        assignee: { select: { id: true, name: true, avatarUrl: true } },
        contact: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
      },
    });

    return task;
  }, { body: UpdateTaskSchema })

  .post('/:id/complete', async ({ user, params, set }) => {
    const existing = await db.task.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Task not found');
    }

    const task = await db.task.update({
      where: { id: params.id },
      data: { status: 'COMPLETED', completedAt: new Date(), updatedBy: user.id },
    });

    return task;
  })

  .post('/:id/snooze', async ({ user, params, body, set }) => {
    const { until } = body as { until: string };

    const existing = await db.task.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Task not found');
    }

    const task = await db.task.update({
      where: { id: params.id },
      data: { snoozedUntil: new Date(until), updatedBy: user.id },
    });

    return task;
  }, { body: t.Object({ until: t.String() }) })

  .delete('/:id', async ({ user, params, set }) => {
    const existing = await db.task.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Task not found');
    }

    await db.task.update({
      where: { id: params.id },
      data: { deletedAt: new Date(), updatedBy: user.id },
    });

    return { message: 'Task deleted successfully' };
  });
