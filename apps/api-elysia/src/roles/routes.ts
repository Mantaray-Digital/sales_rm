import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';
import { SCOPED_PERMISSIONS, ADMIN_PERMISSIONS, SCOPES } from '../types/permissions';

const PermissionSchema = t.Object({
  permission: t.String(),
  scope: t.Union([t.Literal('own'), t.Literal('team'), t.Literal('all')]),
});

const CreateRoleSchema = t.Object({
  name: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  permissions: t.Array(PermissionSchema),
  isDefault: t.Optional(t.Boolean()),
});

const UpdateRoleSchema = t.Partial(CreateRoleSchema);

export const roleRoutes = new Elysia({ prefix: '/roles' })
  .use(authPlugin)

  .get('/', async ({ user }) => {
    return db.role.findMany({
      where: { organizationId: user.organizationId },
      include: {
        permissions: true,
        _count: { select: { users: true } },
      },
      orderBy: { name: 'asc' },
    });
  })

  .get('/permissions', () => {
    return {
      scopedPermissions: SCOPED_PERMISSIONS,
      adminPermissions: ADMIN_PERMISSIONS,
      scopes: SCOPES,
    };
  })

  .get('/:id', async ({ user, params, set }) => {
    const role = await db.role.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: {
        permissions: true,
        users: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    if (!role) {
      set.status = 404;
      throw new Error('Role not found');
    }

    return role;
  })

  .post('/', async ({ user, body }) => {
    const { permissions, ...roleData } = body;

    const role = await db.role.create({
      data: {
        ...roleData,
        organizationId: user.organizationId,
        permissions: {
          create: permissions.map((p) => ({
            permission: p.permission,
            scope: p.scope,
          })),
        },
      },
      include: { permissions: true },
    });

    return role;
  }, { body: CreateRoleSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const existing = await db.role.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Role not found');
    }

    const { permissions, ...roleData } = body;

    const role = await db.role.update({
      where: { id: params.id },
      data: {
        ...roleData,
        ...(permissions && {
          permissions: {
            deleteMany: {},
            create: permissions.map((p) => ({
              permission: p.permission,
              scope: p.scope,
            })),
          },
        }),
      },
      include: { permissions: true },
    });

    return role;
  }, { body: UpdateRoleSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const existing = await db.role.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: { _count: { select: { users: true } } },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Role not found');
    }

    if (existing._count.users > 0) {
      throw new Error('Cannot delete role with assigned users');
    }

    await db.role.delete({ where: { id: params.id } });

    return { message: 'Role deleted successfully' };
  });
