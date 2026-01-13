import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

const CreateStageSchema = t.Object({
  name: t.String({ minLength: 1 }),
  probability: t.Optional(t.Number({ minimum: 0, maximum: 100 })),
  color: t.Optional(t.String()),
  order: t.Optional(t.Number()),
});

const UpdateStageSchema = t.Partial(CreateStageSchema);

const ReorderStagesSchema = t.Object({
  stages: t.Array(t.Object({
    id: t.String(),
    order: t.Number(),
  })),
});

// Type for the authenticated user from authPlugin
interface AuthUser {
  id: string;
  organizationId: string;
  role: string;
}

interface CreateStageBody {
  name: string;
  probability?: number;
  color?: string;
  order?: number;
}

interface ReorderStagesBody {
  stages: { id: string; order: number }[];
}

export const dealStageRoutes = new Elysia({ prefix: '/deal-stages' })
  .use(authPlugin)

  // List all deal stages for the organization
  .get('/', async (ctx) => {
    const user = ctx.user as AuthUser;
    console.log('[deal-stages GET /] User:', { id: user.id, organizationId: user.organizationId, role: user.role });

    const stages = await db.dealStage.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { order: 'asc' },
      include: {
        _count: { select: { deals: true } },
      },
    });

    console.log('[deal-stages GET /] Found', stages.length, 'stages:', stages.map(s => ({ id: s.id, name: s.name, order: s.order })));

    // Return in standardized format: { data: [...] }
    return { data: stages };
  })

  // Get a single stage
  .get('/:id', async (ctx) => {
    const user = ctx.user as AuthUser;
    const { params, set } = ctx;
    const stage = await db.dealStage.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: {
        _count: { select: { deals: true } },
      },
    });

    if (!stage) {
      set.status = 404;
      throw new Error('Deal stage not found');
    }

    return stage;
  })

  // Create a new stage
  .post('/', async (ctx) => {
    const user = ctx.user as AuthUser;
    const body = ctx.body as CreateStageBody;

    // Get the highest order number
    const lastStage = await db.dealStage.findFirst({
      where: { organizationId: user.organizationId },
      orderBy: { order: 'desc' },
    });

    const nextOrder = body.order ?? (lastStage ? lastStage.order + 1 : 0);

    const stage = await db.dealStage.create({
      data: {
        name: body.name,
        probability: body.probability ?? 0,
        color: body.color ?? '#6366f1',
        order: nextOrder,
        organizationId: user.organizationId,
      },
    });

    return stage;
  }, { body: CreateStageSchema })

  // Update a stage
  .patch('/:id', async (ctx) => {
    const user = ctx.user as AuthUser;
    const { params, body, set } = ctx;

    const existing = await db.dealStage.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Deal stage not found');
    }

    const stage = await db.dealStage.update({
      where: { id: params.id },
      data: body as Partial<CreateStageBody>,
    });

    return stage;
  }, { body: UpdateStageSchema })

  // Delete a stage
  .delete('/:id', async (ctx) => {
    const user = ctx.user as AuthUser;
    const { params, set } = ctx;

    const existing = await db.dealStage.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: { _count: { select: { deals: true } } },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Deal stage not found');
    }

    // Don't allow deletion if there are deals in this stage
    if (existing._count.deals > 0) {
      set.status = 400;
      throw new Error('Cannot delete stage with existing deals. Move deals to another stage first.');
    }

    await db.dealStage.delete({ where: { id: params.id } });

    return { message: 'Deal stage deleted successfully' };
  })

  // Reorder stages
  .post('/reorder', async (ctx) => {
    const user = ctx.user as AuthUser;
    const body = ctx.body as ReorderStagesBody;

    // Update all stages with their new order
    await Promise.all(
      body.stages.map((stage) =>
        db.dealStage.update({
          where: { id: stage.id },
          data: { order: stage.order },
        })
      )
    );

    // Return updated stages
    const stages = await db.dealStage.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { order: 'asc' },
    });

    return stages;
  }, { body: ReorderStagesSchema });

// Default deal stages to create for new organizations
export const DEFAULT_DEAL_STAGES = [
  { name: 'Lead', probability: 10, color: '#6366f1', order: 0 },
  { name: 'Qualified', probability: 25, color: '#8b5cf6', order: 1 },
  { name: 'Proposal', probability: 50, color: '#a855f7', order: 2 },
  { name: 'Negotiation', probability: 75, color: '#d946ef', order: 3 },
  { name: 'Closed', probability: 100, color: '#22c55e', order: 4 },
];

// Helper function to create default stages for an organization
export async function createDefaultStages(organizationId: string) {
  return db.dealStage.createMany({
    data: DEFAULT_DEAL_STAGES.map((stage) => ({
      ...stage,
      organizationId,
    })),
  });
}
