import { Elysia, t } from 'elysia';
import { db } from '../db';

const CreateSequenceSchema = t.Object({
  name: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  trigger: t.Union([
    t.Literal('MANUAL'),
    t.Literal('STAGE_CHANGE'),
    t.Literal('TAG_ADDED'),
    t.Literal('SCORE_THRESHOLD'),
  ]),
  triggerConfig: t.Optional(t.Any()),
  isActive: t.Optional(t.Boolean()),
});

const UpdateSequenceSchema = t.Partial(CreateSequenceSchema);

const CreateStepSchema = t.Object({
  templateId: t.String(),
  order: t.Optional(t.Number()),
  delayMinutes: t.Optional(t.Number()),
});

const UpdateStepSchema = t.Partial(CreateStepSchema);

const ReorderStepsSchema = t.Object({
  steps: t.Array(t.Object({
    id: t.String(),
    order: t.Number(),
  })),
});

const EnrollLeadSchema = t.Object({
  leadIds: t.Array(t.String()),
});

interface AuthUser {
  id: string;
  organizationId: string;
  role: string;
}

export const emailSequenceRoutes = new Elysia({ prefix: '/email-sequences' })

  .get('/', async ({ user, query }) => {
    const { page = 1, limit = 20, search, isActive } = query;

    const where: any = { organizationId: user.organizationId };

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    const [data, total] = await Promise.all([
      db.emailSequence.findMany({
        where,
        include: {
          _count: { select: { steps: true, enrollments: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      db.emailSequence.count({ where }),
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

  .get('/:id', async ({ user, params, set }) => {
    const sequence = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: {
        steps: {
          include: { template: true },
          orderBy: { order: 'asc' },
        },
        _count: { select: { enrollments: true } },
      },
    });

    if (!sequence) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    return sequence;
  })

  .post('/', async ({ user, body }) => {
    const sequenceData = body as any;

    const sequence = await db.emailSequence.create({
      data: {
        name: sequenceData.name,
        description: sequenceData.description,
        trigger: sequenceData.trigger,
        triggerConfig: sequenceData.triggerConfig,
        isActive: sequenceData.isActive ?? true,
        organizationId: user.organizationId,
      },
    });

    return sequence;
  }, { body: CreateSequenceSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const existing = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const sequence = await db.emailSequence.update({
      where: { id: params.id },
      data: body as any,
    });

    return sequence;
  }, { body: UpdateSequenceSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const existing = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    await db.emailSequence.delete({ where: { id: params.id } });

    return { message: 'Email sequence deleted successfully' };
  })

  .post('/:id/activate', async ({ user, params, set }) => {
    const existing = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const sequence = await db.emailSequence.update({
      where: { id: params.id },
      data: { isActive: true },
    });

    return sequence;
  })

  .post('/:id/pause', async ({ user, params, set }) => {
    const existing = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const sequence = await db.emailSequence.update({
      where: { id: params.id },
      data: { isActive: false },
    });

    return sequence;
  })

  .get('/:id/steps', async ({ user, params, set }) => {
    const sequence = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!sequence) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const steps = await db.sequenceStep.findMany({
      where: { sequenceId: params.id },
      include: { template: true },
      orderBy: { order: 'asc' },
    });

    return { data: steps };
  })

  .post('/:id/steps', async ({ user, params, body, set }) => {
    const sequence = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!sequence) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const stepData = body as any;

    const lastStep = await db.sequenceStep.findFirst({
      where: { sequenceId: params.id },
      orderBy: { order: 'desc' },
    });

    const nextOrder = stepData.order ?? (lastStep ? lastStep.order + 1 : 0);

    const step = await db.sequenceStep.create({
      data: {
        sequenceId: params.id,
        templateId: stepData.templateId,
        order: nextOrder,
        delayMinutes: stepData.delayMinutes ?? 0,
      },
      include: { template: true },
    });

    return step;
  }, { body: CreateStepSchema })

  .patch('/:id/steps/:stepId', async ({ user, params, body, set }) => {
    const sequence = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!sequence) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const existing = await db.sequenceStep.findFirst({
      where: { id: params.stepId, sequenceId: params.id },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Step not found');
    }

    const step = await db.sequenceStep.update({
      where: { id: params.stepId },
      data: body as any,
      include: { template: true },
    });

    return step;
  }, { body: UpdateStepSchema })

  .delete('/:id/steps/:stepId', async ({ user, params, set }) => {
    const sequence = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!sequence) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const existing = await db.sequenceStep.findFirst({
      where: { id: params.stepId, sequenceId: params.id },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Step not found');
    }

    await db.sequenceStep.delete({ where: { id: params.stepId } });

    return { message: 'Step deleted successfully' };
  })

  .post('/:id/steps/reorder', async ({ user, params, body, set }) => {
    const sequence = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!sequence) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const { steps } = body as { steps: { id: string; order: number }[] };

    await Promise.all(
      steps.map((step) =>
        db.sequenceStep.update({
          where: { id: step.id },
          data: { order: step.order },
        })
      )
    );

    const updatedSteps = await db.sequenceStep.findMany({
      where: { sequenceId: params.id },
      include: { template: true },
      orderBy: { order: 'asc' },
    });

    return { data: updatedSteps };
  }, { body: ReorderStepsSchema })

  .post('/:id/enroll', async ({ user, params, body, set }) => {
    const sequence = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: { steps: true },
    });

    if (!sequence) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    if (!sequence.isActive) {
      set.status = 400;
      throw new Error('Cannot enroll in inactive sequence');
    }

    const { leadIds } = body as { leadIds: string[] };

    const enrollments = await Promise.all(
      leadIds.map(async (leadId) => {
        const existing = await db.sequenceEnrollment.findFirst({
          where: { sequenceId: params.id, leadId },
        });

        if (existing) {
          return { leadId, message: 'Already enrolled' };
        }

        const enrollment = await db.sequenceEnrollment.create({
          data: {
            sequenceId: params.id,
            leadId,
            status: 'ACTIVE',
            currentStep: 0,
          },
        });

        const firstStep = sequence.steps[0];
        if (firstStep) {
          await db.stepExecution.create({
            data: {
              enrollmentId: enrollment.id,
              stepId: firstStep.id,
              status: 'PENDING',
              scheduledAt: new Date(Date.now() + firstStep.delayMinutes * 60 * 1000),
            },
          });
        }

        return { leadId, enrollmentId: enrollment.id };
      })
    );

    return { data: enrollments };
  }, { body: EnrollLeadSchema })

  .delete('/:id/enrollments/:enrollmentId', async ({ user, params, set }) => {
    const enrollment = await db.sequenceEnrollment.findFirst({
      where: { id: params.enrollmentId },
      include: { sequence: true },
    });

    if (!enrollment) {
      set.status = 404;
      throw new Error('Enrollment not found');
    }

    if (enrollment.sequence.organizationId !== user.organizationId) {
      set.status = 403;
      throw new Error('Access denied');
    }

    await db.sequenceEnrollment.update({
      where: { id: params.enrollmentId },
      data: { status: 'CANCELLED', pausedAt: new Date() },
    });

    await db.stepExecution.updateMany({
      where: { enrollmentId: params.enrollmentId, status: 'PENDING' },
      data: { status: 'SKIPPED' },
    });

    return { message: 'Enrollment cancelled successfully' };
  })

  .get('/:id/enrollments', async ({ user, params, query, set }) => {
    const sequence = await db.emailSequence.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!sequence) {
      set.status = 404;
      throw new Error('Email sequence not found');
    }

    const { page = 1, limit = 20, status } = query;

    const where: any = { sequenceId: params.id };
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      db.sequenceEnrollment.findMany({
        where,
        include: {
          lead: { select: { id: true, firstName: true, lastName: true, email: true } },
          _count: { select: { executions: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      db.sequenceEnrollment.count({ where }),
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
  });

export const emailSequenceRoutesRaw = emailSequenceRoutes;
