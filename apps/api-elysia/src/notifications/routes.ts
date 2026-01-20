import { Elysia, t } from 'elysia';
import { db } from '../db';

export const notificationRoutes = new Elysia({ prefix: '/notifications' })

  .get('/', async ({ user, query }) => {
    const { page = 1, limit = 20, unreadOnly } = query;

    const where: any = { userId: user.id };
    if (unreadOnly === 'true') {
      where.readAt = null;
    }

    const [data, total, unreadCount] = await Promise.all([
      db.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
      db.notification.count({ where }),
      db.notification.count({ where: { userId: user.id, readAt: null } }),
    ]);

    return {
      data,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
        unreadCount,
      },
    };
  })

  .get('/unread-count', async ({ user }) => {
    const count = await db.notification.count({
      where: { userId: user.id, readAt: null },
    });

    return { count };
  })

  .get('/count', async ({ user }) => {
    const count = await db.notification.count({
      where: { userId: user.id, readAt: null },
    });

    return { count };
  })

  .patch('/:id/read', async ({ user, params, set }) => {
    const notification = await db.notification.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!notification) {
      set.status = 404;
      throw new Error('Notification not found');
    }

    const updated = await db.notification.update({
      where: { id: params.id },
      data: { readAt: new Date() },
    });

    return updated;
  })

  .post('/mark-all-read', async ({ user }) => {
    await db.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() },
    });

    return { message: 'All notifications marked as read' };
  })

  .delete('/:id', async ({ user, params, set }) => {
    const notification = await db.notification.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!notification) {
      set.status = 404;
      throw new Error('Notification not found');
    }

    await db.notification.delete({ where: { id: params.id } });

    return { message: 'Notification deleted' };
  });

export const notificationRoutesRaw = notificationRoutes;
