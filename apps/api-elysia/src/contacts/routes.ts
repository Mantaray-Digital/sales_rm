import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

const CreateContactSchema = t.Object({
  name: t.String({ minLength: 1 }),
  email: t.Optional(t.String({ format: 'email' })),
  phone: t.Optional(t.String()),
  title: t.Optional(t.String()),
  company: t.Optional(t.String()),
  status: t.Optional(t.String()),
  accountId: t.Optional(t.String()),
  leadSourceId: t.Optional(t.String()),
  notes: t.Optional(t.String()),
  tagIds: t.Optional(t.Array(t.String())),
});

const UpdateContactSchema = t.Partial(CreateContactSchema);

const QuerySchema = t.Object({
  page: t.Optional(t.Numeric({ default: 1 })),
  limit: t.Optional(t.Numeric({ default: 20 })),
  sortBy: t.Optional(t.String({ default: 'createdAt' })),
  sortOrder: t.Optional(t.Union([t.Literal('asc'), t.Literal('desc')])),
  search: t.Optional(t.String()),
  status: t.Optional(t.String()),
  accountId: t.Optional(t.String()),
  leadSourceId: t.Optional(t.String()),
  tagId: t.Optional(t.String()),
  ownerId: t.Optional(t.String()),
});

async function buildWhereClause(
  organizationId: string,
  role: string,
  userId: string,
) {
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

export const contactRoutes = new Elysia({ prefix: '/contacts' })
  .use(authPlugin)

  .get('/', async ({ user, query }) => {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      status,
      accountId,
      leadSourceId,
      tagId,
      ownerId,
    } = query;

    const where = await buildWhereClause(user.organizationId, user.role, user.id);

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
        orderBy: { [sortBy]: sortOrder },
      }),
      db.contact.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  }, { query: QuerySchema })

  .get('/:id', async ({ user, params, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const contact = await db.contact.findFirst({
      where: { ...where, id: params.id },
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
        tasks: {
          where: { status: { not: 'COMPLETED' } },
          orderBy: { dueDate: 'asc' },
          take: 5,
        },
      },
    });

    if (!contact) {
      set.status = 404;
      throw new Error('Contact not found');
    }

    return contact;
  })

  .post('/', async ({ user, body }) => {
    const { tagIds, ...contactData } = body;

    const contact = await db.contact.create({
      data: {
        ...contactData,
        organizationId: user.organizationId,
        ownerId: user.id,
        createdBy: user.id,
        updatedBy: user.id,
        ...(tagIds?.length && {
          tags: { create: tagIds.map((tagId) => ({ tagId })) },
        }),
      },
      include: {
        account: { select: { id: true, name: true } },
        tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
        owner: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return contact;
  }, { body: CreateContactSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existingContact = await db.contact.findFirst({
      where: { ...where, id: params.id },
    });

    if (!existingContact) {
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
            create: tagIds.map((tagId) => ({ tagId })),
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
  }, { body: UpdateContactSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existingContact = await db.contact.findFirst({
      where: { ...where, id: params.id },
    });

    if (!existingContact) {
      set.status = 404;
      throw new Error('Contact not found');
    }

    await db.contact.update({
      where: { id: params.id },
      data: { deletedAt: new Date(), updatedBy: user.id },
    });

    return { message: 'Contact deleted successfully' };
  })

  .post('/bulk/delete', async ({ user, body, set }) => {
    const { ids } = body as { ids: string[] };
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const result = await db.contact.updateMany({
      where: { ...where, id: { in: ids } },
      data: { deletedAt: new Date(), updatedBy: user.id },
    });

    return { deleted: result.count };
  }, { body: t.Object({ ids: t.Array(t.String()) }) })

  .post('/bulk/tags', async ({ user, body }) => {
    const { ids, tagIds } = body as { ids: string[]; tagIds: string[] };
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const contacts = await db.contact.findMany({
      where: { ...where, id: { in: ids } },
      select: { id: true },
    });

    await db.$transaction([
      db.contactTag.deleteMany({ where: { contactId: { in: ids } } }),
      db.contactTag.createMany({
        data: contacts.flatMap((contact) =>
          tagIds.map((tagId) => ({ contactId: contact.id, tagId }))
        ),
      }),
    ]);

    return { updated: contacts.length };
  }, { body: t.Object({ ids: t.Array(t.String()), tagIds: t.Array(t.String()) }) })

  .post('/bulk/owner', async ({ user, body }) => {
    const { ids, ownerId } = body as { ids: string[]; ownerId: string };
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const result = await db.contact.updateMany({
      where: { ...where, id: { in: ids } },
      data: { ownerId, updatedBy: user.id },
    });

    return { updated: result.count };
  }, { body: t.Object({ ids: t.Array(t.String()), ownerId: t.String() }) });
