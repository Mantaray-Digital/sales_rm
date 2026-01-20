import { Elysia, t } from 'elysia';
import { db } from '../db';

const CreateStageSchema = t.Object({
  name: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  color: t.Optional(t.String()),
  order: t.Optional(t.Number()),
  isConvertible: t.Optional(t.Boolean()),
});

const UpdateStageSchema = t.Partial(CreateStageSchema);

const ReorderStagesSchema = t.Object({
  stages: t.Array(t.Object({
    id: t.String(),
    order: t.Number(),
  })),
});

interface AuthUser {
  id: string;
  organizationId: string;
  role: string;
}

interface CreateStageBody {
  name: string;
  description?: string;
  color?: string;
  order?: number;
  isConvertible?: boolean;
}

interface ReorderStagesBody {
  stages: { id: string; order: number }[];
}

export const leadStageRoutes = new Elysia({ prefix: '/lead-stages' })

  .post('/init', async (ctx) => {
    const user = ctx.user as AuthUser;

    const existingStages = await db.leadStage.count({
      where: { organizationId: user.organizationId },
    });

    if (existingStages > 0) {
      const stages = await db.leadStage.findMany({
        where: { organizationId: user.organizationId },
        orderBy: { order: 'asc' },
      });
      return { data: stages, message: 'Stages already exist' };
    }

    await db.leadStage.createMany({
      data: DEFAULT_LEAD_STAGES.map((stage) => ({
        ...stage,
        organizationId: user.organizationId,
      })),
    });

    const stages = await db.leadStage.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { order: 'asc' },
    });

    return { data: stages, message: 'Default stages created' };
  })

  .post('/admin-migrate', async () => {
    const organizationsWithoutStages = await db.$queryRaw`
      SELECT DISTINCT o.id
      FROM organizations o
      WHERE NOT EXISTS (
        SELECT 1 FROM lead_stages ls
        WHERE ls."organizationId" = o.id
      )
    ` as any[];

    for (const org of organizationsWithoutStages) {
      await db.leadStage.createMany({
        data: DEFAULT_LEAD_STAGES.map((stage) => ({
          ...stage,
          organizationId: (org as any).id,
        })),
      });
    }

    return {
      message: `Created lead stages for ${organizationsWithoutStages.length} organizations`,
      count: organizationsWithoutStages.length,
    };
  })

  .get('/', async (ctx) => {
    const user = ctx.user as AuthUser;

    const stages = await db.leadStage.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { order: 'asc' },
      include: {
        _count: { select: { leads: true } },
      },
    });

    if (stages.length === 0) {
      throw new Error('No lead stages found');
    }

    return { data: stages };
  })

  // Get a single stage
  .get('/:id', async (ctx) => {
    const user = ctx.user as AuthUser;
    const { params, set } = ctx;
    
    const stage = await db.leadStage.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: {
        _count: { select: { leads: true } },
      },
    });

    if (!stage) {
      set.status = 404;
      throw new Error('Lead stage not found');
    }

    return stage;
  })

  // Create a new stage
  .post('/', async (ctx) => {
    const user = ctx.user as AuthUser;
    const body = ctx.body as CreateStageBody;

    // Get the highest order number
    const lastStage = await db.leadStage.findFirst({
      where: { organizationId: user.organizationId },
      orderBy: { order: 'desc' },
    });

    const nextOrder = body.order ?? (lastStage ? lastStage.order + 1 : 0);

    const stage = await db.leadStage.create({
      data: {
        name: body.name,
        description: body.description,
        color: body.color ?? '#3b82f6',
        order: nextOrder,
        isConvertible: body.isConvertible ?? false,
        organizationId: user.organizationId,
      },
    });

    return stage;
  }, { body: CreateStageSchema })

  // Update a stage
  .patch('/:id', async (ctx) => {
    const user = ctx.user as AuthUser;
    const { params, body, set } = ctx;

    const existing = await db.leadStage.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Lead stage not found');
    }

    const stage = await db.leadStage.update({
      where: { id: params.id },
      data: body as Partial<CreateStageBody>,
    });

    return stage;
  }, { body: UpdateStageSchema })

  // Delete a stage
  .delete('/:id', async (ctx) => {
    const user = ctx.user as AuthUser;
    const { params, set } = ctx;

    const existing = await db.leadStage.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: { _count: { select: { leads: true } } },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Lead stage not found');
    }

    // Don't allow deletion if there are leads in this stage
    if (existing._count.leads > 0) {
      set.status = 400;
      throw new Error('Cannot delete stage with existing leads. Move leads to another stage first.');
    }

    await db.leadStage.delete({ where: { id: params.id } });

    return { message: 'Lead stage deleted successfully' };
  })

  // Reorder stages
  .post('/reorder', async (ctx) => {
    const user = ctx.user as AuthUser;
    const body = ctx.body as ReorderStagesBody;

    // Update all stages with their new order
    await Promise.all(
      body.stages.map((stage) =>
        db.leadStage.update({
          where: { id: stage.id },
          data: { order: stage.order },
        })
      )
    );

    // Return updated stages
    const stages = await db.leadStage.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { order: 'asc' },
    });

    return { data: stages };
  }, { body: ReorderStagesSchema });

// Default lead stages to create for new organizations
export const DEFAULT_LEAD_STAGES = [
  { name: 'New', description: 'Fresh leads that need initial contact', order: 0, color: '#6b7280', isDefault: true, isConvertible: false },
  { name: 'Contacted', description: 'Leads that have been reached out to', order: 1, color: '#3b82f6', isDefault: false, isConvertible: false },
  { name: 'Qualified', description: 'Leads that meet qualification criteria', order: 2, color: '#8b5cf6', isDefault: false, isConvertible: false },
  { name: 'Nurturing', description: 'Leads in nurturing sequences', order: 3, color: '#f59e0b', isDefault: false, isConvertible: false },
  { name: 'Opportunity', description: 'Ready to convert to deal', order: 4, color: '#10b981', isDefault: false, isConvertible: true },
  { name: 'Lost', description: 'Leads that did not convert', order: 5, color: '#ef4444', isDefault: false, isConvertible: false },
];

// Helper function to create default stages for an organization
export async function createDefaultLeadStages(organizationId: string) {
  return db.leadStage.createMany({
    data: DEFAULT_LEAD_STAGES.map((stage) => ({
      ...stage,
      organizationId,
    })),
  });
}

export const leadStageRoutesRaw = leadStageRoutes;
