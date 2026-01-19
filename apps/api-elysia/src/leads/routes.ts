import { Elysia, t } from 'elysia';
import { db } from '../db';

const CreateLeadSchema = t.Object({
  firstName: t.Optional(t.String()),
  lastName: t.Optional(t.String()),
  email: t.Optional(t.String()),
  phone: t.Optional(t.String()),
  company: t.Optional(t.String()),
  jobTitle: t.Optional(t.String()),
  website: t.Optional(t.String()),
  stageId: t.String(),
  ownerId: t.Optional(t.String()),
  leadSourceId: t.Optional(t.String()),
  score: t.Optional(t.Number({ minimum: 0, maximum: 100 })),
  temperature: t.Optional(t.Union([t.Literal('HOT'), t.Literal('WARM'), t.Literal('COLD')])),
  priority: t.Optional(t.Union([t.Literal('HIGH'), t.Literal('MEDIUM'), t.Literal('LOW')])),
  notes: t.Optional(t.String()),
  customFields: t.Optional(t.Any()),
  tagIds: t.Optional(t.Array(t.String())),
});

const UpdateLeadSchema = t.Partial(CreateLeadSchema);

const MoveLeadSchema = t.Object({
  stageId: t.String(),
});

const UpdateScoreSchema = t.Object({
  score: t.Number({ minimum: 0, maximum: 100 }),
});

const BulkActionSchema = t.Object({
  leadIds: t.Array(t.String()),
});

const BulkMoveSchema = t.Object({
  leadIds: t.Array(t.String()),
  stageId: t.String(),
});

const BulkAssignSchema = t.Object({
  leadIds: t.Array(t.String()),
  ownerId: t.String(),
});

const ConvertToContactSchema = t.Object({
  accountId: t.Optional(t.String()),
  createNewAccount: t.Optional(t.Boolean()),
  accountName: t.Optional(t.String()),
});

const ConvertToDealSchema = t.Object({
  accountId: t.Optional(t.String()),
  createNewAccount: t.Optional(t.Boolean()),
  accountName: t.Optional(t.String()),
  dealName: t.String(),
  dealValue: t.Optional(t.Number()),
  dealStageId: t.String(),
  expectedCloseDate: t.Optional(t.String()),
});

interface AuthUser {
  id: string;
  organizationId: string;
  role: string;
}

async function buildWhereClause(organizationId: string, role: string, userId: string) {
  const baseWhere: any = { organizationId, deletedAt: null };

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

export const leadRoutes = new Elysia({ prefix: '/leads' })

  .get('/', async ({ user, query }) => {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      stageId,
      ownerId,
      status,
      temperature,
      priority,
      minScore,
      maxScore,
      tagId,
      leadSourceId,
    } = query;

    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (stageId) where.stageId = stageId;
    if (ownerId) where.ownerId = ownerId;
    if (status) where.status = status;
    if (temperature) where.temperature = temperature;
    if (priority) where.priority = priority;
    if (leadSourceId) where.leadSourceId = leadSourceId;

    if (minScore || maxScore) {
      where.score = {};
      if (minScore) where.score.gte = Number(minScore);
      if (maxScore) where.score.lte = Number(maxScore);
    }

    if (tagId) {
      where.tags = { some: { tagId } };
    }

    const [data, total] = await Promise.all([
      db.lead.findMany({
        where,
        include: {
          stage: { select: { id: true, name: true, color: true, order: true, isConvertible: true } },
          owner: { select: { id: true, name: true, avatarUrl: true } },
          leadSource: { select: { id: true, name: true } },
          tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
          _count: { select: { activities: true, tasks: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { [sortBy as string]: sortOrder },
      }),
      db.lead.count({ where }),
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
  })

  .get('/pipeline', async ({ user }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const stages = await db.leadStage.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { order: 'asc' },
      include: {
        leads: {
          where: { ...where, status: { not: 'CONVERTED' } },
          include: {
            owner: { select: { id: true, name: true, avatarUrl: true } },
            tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { leads: true } },
      },
    });

    return { data: stages };
  })

  .get('/stats', async ({ user }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const [totalLeads, byStatus, byStage, byTemperature, avgScore] = await Promise.all([
      db.lead.count({ where }),
      db.lead.groupBy({
        by: ['status'],
        where,
        _count: true,
      }),
      db.lead.groupBy({
        by: ['stageId'],
        where,
        _count: true,
      }),
      db.lead.groupBy({
        by: ['temperature'],
        where,
        _count: true,
      }),
      db.lead.aggregate({
        where,
        _avg: { score: true },
      }),
    ]);

    return {
      totalLeads,
      byStatus,
      byStage,
      byTemperature,
      avgScore: avgScore._avg.score ?? 0,
    };
  })

  .get('/:id', async ({ user, params, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const lead = await db.lead.findFirst({
      where: { ...where, id: params.id },
      include: {
        stage: true,
        owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
        leadSource: true,
        form: { select: { id: true, name: true } },
        tags: { include: { tag: true } },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        },
        tasks: {
          where: { deletedAt: null },
          orderBy: { dueDate: 'asc' },
          include: { assignee: { select: { id: true, name: true, avatarUrl: true } } },
        },
      },
    });

    if (!lead) {
      set.status = 404;
      throw new Error('Lead not found');
    }

    return lead;
  })

  .post('/', async ({ user, body }) => {
    const leadData = body as any;

    const stage = await db.leadStage.findFirst({
      where: { id: leadData.stageId, organizationId: user.organizationId },
    });

    if (!stage) {
      throw new Error('Invalid stage');
    }

    const lead = await db.lead.create({
      data: {
        firstName: leadData.firstName,
        lastName: leadData.lastName,
        email: leadData.email,
        phone: leadData.phone,
        company: leadData.company,
        jobTitle: leadData.jobTitle,
        website: leadData.website,
        stageId: leadData.stageId,
        ownerId: leadData.ownerId ?? user.id,
        leadSourceId: leadData.leadSourceId,
        score: leadData.score ?? 0,
        temperature: leadData.temperature ?? 'WARM',
        priority: leadData.priority ?? 'MEDIUM',
        notes: leadData.notes,
        customFields: leadData.customFields,
        organizationId: user.organizationId,
        status: 'NEW',
      },
      include: {
        stage: { select: { id: true, name: true, color: true } },
        owner: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    if (leadData.tagIds?.length) {
      await db.leadTag.createMany({
        data: leadData.tagIds.map((tagId: string) => ({
          leadId: lead.id,
          tagId,
        })),
      });
    }

    return lead;
  }, { body: CreateLeadSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);
    const leadData = body as any;

    const existing = await db.lead.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Lead not found');
    }

    const { tagIds, ...updateData } = leadData;

    const lead = await db.lead.update({
      where: { id: params.id },
      data: updateData,
      include: {
        stage: { select: { id: true, name: true, color: true } },
        owner: { select: { id: true, name: true, avatarUrl: true } },
        tags: { include: { tag: true } },
      },
    });

    if (tagIds !== undefined) {
      await db.leadTag.deleteMany({ where: { leadId: params.id } });
      if (tagIds.length) {
        await db.leadTag.createMany({
          data: tagIds.map((tagId: string) => ({
            leadId: params.id,
            tagId,
          })),
        });
      }
    }

    return lead;
  }, { body: UpdateLeadSchema })

  .patch('/:id/stage', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.lead.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Lead not found');
    }

    const stage = await db.leadStage.findFirst({
      where: { id: body.stageId, organizationId: user.organizationId },
    });

    if (!stage) {
      set.status = 400;
      throw new Error('Invalid stage');
    }

    const lead = await db.lead.update({
      where: { id: params.id },
      data: { stageId: body.stageId },
      include: {
        stage: { select: { id: true, name: true, color: true, isConvertible: true } },
      },
    });

    await db.activity.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        leadId: params.id,
        type: 'STAGE_CHANGE',
        subject: `Moved to ${stage.name}`,
        description: `Lead moved from previous stage to ${stage.name}`,
        occurredAt: new Date(),
      },
    });

    return lead;
  }, { body: MoveLeadSchema })

  .patch('/:id/score', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.lead.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Lead not found');
    }

    const lead = await db.lead.update({
      where: { id: params.id },
      data: { score: body.score },
    });

    return lead;
  }, { body: UpdateScoreSchema })

  .patch('/:id/owner', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.lead.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Lead not found');
    }

    const { ownerId } = body as { ownerId: string };

    const newOwner = await db.user.findFirst({
      where: { id: ownerId, organizationId: user.organizationId },
    });

    if (!newOwner) {
      set.status = 400;
      throw new Error('Invalid owner');
    }

    const lead = await db.lead.update({
      where: { id: params.id },
      data: { ownerId },
      include: {
        owner: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return lead;
  }, { body: t.Object({ ownerId: t.String() }) })

  .post('/:id/convert/contact', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);
    const convertData = body as any;

    const lead = await db.lead.findFirst({
      where: { ...where, id: params.id },
      include: { stage: true },
    });

    if (!lead) {
      set.status = 404;
      throw new Error('Lead not found');
    }

    if (lead.status === 'CONVERTED') {
      set.status = 400;
      throw new Error('Lead already converted');
    }

    let accountId = convertData.accountId;

    if (convertData.createNewAccount && convertData.accountName) {
      const account = await db.account.create({
        data: {
          name: convertData.accountName,
          organizationId: user.organizationId,
          ownerId: lead.ownerId ?? user.id,
          createdBy: user.id,
          updatedBy: user.id,
        },
      });
      accountId = account.id;
    }

    const contact = await db.contact.create({
      data: {
        name: [lead.firstName, lead.lastName].filter(Boolean).join(' ') || 'Unknown',
        email: lead.email ?? '',
        phone: lead.phone,
        title: lead.jobTitle,
        organizationId: user.organizationId,
        ownerId: lead.ownerId ?? user.id,
        accountId,
        status: 'PROSPECT',
        createdBy: user.id,
        updatedBy: user.id,
      },
    });

    await db.lead.update({
      where: { id: params.id },
      data: {
        status: 'CONVERTED',
        convertedAt: new Date(),
        convertedToContactId: contact.id,
      },
    });

    await db.activity.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        leadId: params.id,
        contactId: contact.id,
        type: 'STATUS_CHANGE',
        subject: 'Lead converted to contact',
        description: `Lead converted to contact: ${contact.name}`,
        occurredAt: new Date(),
      },
    });

    return { lead: { id: lead.id, status: 'CONVERTED' }, contact };
  }, { body: ConvertToContactSchema })

  .post('/:id/convert/deal', async ({ user, params, body, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);
    const convertData = body as any;

    const lead = await db.lead.findFirst({
      where: { ...where, id: params.id },
      include: { stage: true },
    });

    if (!lead) {
      set.status = 404;
      throw new Error('Lead not found');
    }

    if (lead.status === 'CONVERTED') {
      set.status = 400;
      throw new Error('Lead already converted');
    }

    const dealStage = await db.dealStage.findFirst({
      where: { id: convertData.dealStageId, organizationId: user.organizationId },
    });

    if (!dealStage) {
      set.status = 400;
      throw new Error('Invalid deal stage');
    }

    let accountId = convertData.accountId;

    if (convertData.createNewAccount && convertData.accountName) {
      const account = await db.account.create({
        data: {
          name: convertData.accountName,
          organizationId: user.organizationId,
          ownerId: lead.ownerId ?? user.id,
          createdBy: user.id,
          updatedBy: user.id,
        },
      });
      accountId = account.id;
    }

    if (!accountId) {
      set.status = 400;
      throw new Error('Account is required to create a deal');
    }

    const contact = await db.contact.create({
      data: {
        name: [lead.firstName, lead.lastName].filter(Boolean).join(' ') || 'Unknown',
        email: lead.email ?? '',
        phone: lead.phone,
        title: lead.jobTitle,
        organizationId: user.organizationId,
        ownerId: lead.ownerId ?? user.id,
        accountId,
        status: 'PROSPECT',
        createdBy: user.id,
        updatedBy: user.id,
      },
    });

    const deal = await db.deal.create({
      data: {
        name: convertData.dealName,
        value: convertData.dealValue ?? 0,
        stageId: convertData.dealStageId,
        contactId: contact.id,
        accountId,
        organizationId: user.organizationId,
        ownerId: lead.ownerId ?? user.id,
        probability: dealStage.probability,
        weightedValue: (convertData.dealValue ?? 0) * (dealStage.probability / 100),
        expectedCloseDate: convertData.expectedCloseDate
          ? new Date(convertData.expectedCloseDate)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'OPEN',
        createdBy: user.id,
        updatedBy: user.id,
      },
    });

    await db.lead.update({
      where: { id: params.id },
      data: {
        status: 'CONVERTED',
        convertedAt: new Date(),
        convertedToContactId: contact.id,
        convertedToDealId: deal.id,
      },
    });

    await db.activity.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        leadId: params.id,
        contactId: contact.id,
        dealId: deal.id,
        type: 'DEAL_CREATED',
        subject: 'Lead converted to deal',
        description: `Lead converted to deal: ${deal.name}`,
        occurredAt: new Date(),
      },
    });

    return { lead: { id: lead.id, status: 'CONVERTED' }, contact, deal };
  }, { body: ConvertToDealSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const where = await buildWhereClause(user.organizationId, user.role, user.id);

    const existing = await db.lead.findFirst({ where: { ...where, id: params.id } });
    if (!existing) {
      set.status = 404;
      throw new Error('Lead not found');
    }

    await db.lead.update({
      where: { id: params.id },
      data: { deletedAt: new Date() },
    });

    return { message: 'Lead deleted successfully' };
  })

  .post('/bulk/stage', async ({ user, body }) => {
    const { leadIds, stageId } = body as { leadIds: string[]; stageId: string };

    const stage = await db.leadStage.findFirst({
      where: { id: stageId, organizationId: user.organizationId },
    });

    if (!stage) {
      throw new Error('Invalid stage');
    }

    await db.lead.updateMany({
      where: {
        id: { in: leadIds },
        organizationId: user.organizationId,
        deletedAt: null,
      },
      data: { stageId },
    });

    return { message: `${leadIds.length} leads moved to ${stage.name}` };
  }, { body: BulkMoveSchema })

  .post('/bulk/owner', async ({ user, body }) => {
    const { leadIds, ownerId } = body as { leadIds: string[]; ownerId: string };

    const owner = await db.user.findFirst({
      where: { id: ownerId, organizationId: user.organizationId },
    });

    if (!owner) {
      throw new Error('Invalid owner');
    }

    await db.lead.updateMany({
      where: {
        id: { in: leadIds },
        organizationId: user.organizationId,
        deletedAt: null,
      },
      data: { ownerId },
    });

    return { message: `${leadIds.length} leads assigned to ${owner.name}` };
  }, { body: BulkAssignSchema })

  .post('/bulk/delete', async ({ user, body }) => {
    const { leadIds } = body as { leadIds: string[] };

    await db.lead.updateMany({
      where: {
        id: { in: leadIds },
        organizationId: user.organizationId,
        deletedAt: null,
      },
      data: { deletedAt: new Date() },
    });

    return { message: `${leadIds.length} leads deleted` };
  }, { body: BulkActionSchema });

export const leadRoutesRaw = leadRoutes;
