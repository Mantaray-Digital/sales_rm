import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

const CreateAccountSchema = t.Object({
  name: t.String({ minLength: 1 }),
  industry: t.Optional(t.String()),
  website: t.Optional(t.String()),
  phone: t.Optional(t.String()),
  address: t.Optional(t.String()),
  city: t.Optional(t.String()),
  state: t.Optional(t.String()),
  country: t.Optional(t.String()),
  postalCode: t.Optional(t.String()),
  notes: t.Optional(t.String()),
  tagIds: t.Optional(t.Array(t.String())),
});

const UpdateAccountSchema = t.Partial(CreateAccountSchema);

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

export const accountRoutes = new Elysia({ prefix: '/accounts' })
  .use(authPlugin)

  .get('/', async ({ user, query }) => {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc', search, industry, tagId, ownerId } = query;

    const where = await buildWhereClause(user.organizationId, user.role, user.id);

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

    return {
      data,
      meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) },
    };
  })

  .get('/:id', async ({ user, params, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const account = await db.account.findFirst({
      where: { ...where, id: params.id },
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

  .post('/', async ({ user, body }) => {
    const { tagIds, ...accountData } = body;

    const account = await db.account.create({
      data: {
        ...accountData,
        organizationId: user.organizationId,
        ownerId: user.id,
        createdBy: user.id,
        updatedBy: user.id,
        ...(tagIds?.length && {
          tags: { create: tagIds.map((tagId) => ({ tagId })) },
        }),
      },
      include: {
        tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
        owner: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return account;
  }, { body: CreateAccountSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.account.findFirst({ where: { ...where, id: params.id } });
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
            create: tagIds.map((tagId) => ({ tagId })),
          },
        }),
      },
      include: {
        tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
        owner: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return account;
  }, { body: UpdateAccountSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.account.findFirst({ where: { ...where, id: params.id } });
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

  .post('/bulk/delete', async ({ user, body }) => {
    const { ids } = body as { ids: string[] };
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const result = await db.account.updateMany({
      where: { ...where, id: { in: ids } },
      data: { deletedAt: new Date(), updatedBy: user.id },
    });

    return { deleted: result.count };
  }, { body: t.Object({ ids: t.Array(t.String()) }) })

  .post('/bulk/tags', async ({ user, body }) => {
    const { ids, tagIds } = body as { ids: string[]; tagIds: string[] };
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const accounts = await db.account.findMany({
      where: { ...where, id: { in: ids } },
      select: { id: true },
    });

    await db.$transaction([
      db.accountTag.deleteMany({ where: { accountId: { in: ids } } }),
      db.accountTag.createMany({
        data: accounts.flatMap((account) =>
          tagIds.map((tagId) => ({ accountId: account.id, tagId }))
        ),
      }),
    ]);

    return { updated: accounts.length };
  }, { body: t.Object({ ids: t.Array(t.String()), tagIds: t.Array(t.String()) }) })

  .post('/bulk/owner', async ({ user, body }) => {
    const { ids, ownerId } = body as { ids: string[]; ownerId: string };
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const result = await db.account.updateMany({
      where: { ...where, id: { in: ids } },
      data: { ownerId, updatedBy: user.id },
    });

    return { updated: result.count };
  }, { body: t.Object({ ids: t.Array(t.String()), ownerId: t.String() }) });
