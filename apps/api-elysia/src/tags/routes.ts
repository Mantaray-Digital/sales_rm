import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

const CreateTagSchema = t.Object({
  name: t.String({ minLength: 1 }),
  color: t.Optional(t.String()),
  entityType: t.Optional(t.Union([t.Literal('CONTACT'), t.Literal('ACCOUNT'), t.Literal('DEAL')])),
});

const UpdateTagSchema = t.Partial(CreateTagSchema);

export const tagRoutes = new Elysia({ prefix: '/tags' })
  .use(authPlugin)

  .get('/', async ({ user, query }) => {
    const { entityType } = query;

    const where: any = { organizationId: user.organizationId };
    if (entityType) where.entityType = entityType;

    const tags = await db.tag.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    // Return in standardized format: { data: [...] }
    return { data: tags };
  })

  .get('/:id', async ({ user, params, set }) => {
    const tag = await db.tag.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!tag) {
      set.status = 404;
      throw new Error('Tag not found');
    }

    return tag;
  })

  .post('/', async ({ user, body }) => {
    const tag = await db.tag.create({
      data: {
        ...body,
        organizationId: user.organizationId,
      },
    });

    return tag;
  }, { body: CreateTagSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const existing = await db.tag.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Tag not found');
    }

    const tag = await db.tag.update({
      where: { id: params.id },
      data: body,
    });

    return tag;
  }, { body: UpdateTagSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const existing = await db.tag.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Tag not found');
    }

    await db.tag.delete({ where: { id: params.id } });

    return { message: 'Tag deleted successfully' };
  });
