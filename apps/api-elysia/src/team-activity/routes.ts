import { Elysia, t } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

export const teamActivityRoutes = new Elysia({ prefix: '/team-activity' })
  .use(authPlugin)

  // Get team activity logs (audit trail)
  .get('/', async ({ user, query }) => {
    const {
      page = 1,
      limit = 20,
      userId,
      entityType,
      action,
      dateFrom,
      dateTo,
    } = query;

    const where: any = { organizationId: user.organizationId };

    if (userId) where.userId = userId;
    if (entityType) where.entityType = entityType;
    if (action) where.action = action;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }

    // Get activities from the Activity table instead of AuditLog
    // since we're tracking user activities for the team feed
    const [data, total] = await Promise.all([
      db.activity.findMany({
        where: { organizationId: user.organizationId },
        include: {
          user: {
            select: { id: true, name: true, avatarUrl: true, role: true },
          },
          contact: { select: { id: true, name: true } },
          account: { select: { id: true, name: true } },
          deal: { select: { id: true, name: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      db.activity.count({ where: { organizationId: user.organizationId } }),
    ]);

    // Transform activities to match the expected format
    const transformedData = data.map((activity) => ({
      id: activity.id,
      entityType: activity.contactId ? 'Contact' : activity.accountId ? 'Account' : activity.dealId ? 'Deal' : 'Activity',
      entityId: activity.contactId || activity.accountId || activity.dealId || activity.id,
      action: activity.type,
      changes: {
        subject: activity.subject,
        description: activity.description,
        contact: activity.contact?.name,
        account: activity.account?.name,
        deal: activity.deal?.name,
      },
      createdAt: activity.createdAt.toISOString(),
      user: activity.user,
    }));

    return {
      data: transformedData,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  })

  // Get activity summary for reporting
  .get('/summary', async ({ user, query }) => {
    const { period = 'week' } = query;

    let startDate: Date;
    const endDate = new Date();

    switch (period) {
      case 'day':
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'month':
        startDate = new Date();
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
      default:
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);
        break;
    }

    const activities = await db.activity.findMany({
      where: {
        organizationId: user.organizationId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    // Group by user
    const byUserMap = new Map<string, { user: any; count: number }>();
    activities.forEach((activity) => {
      if (activity.user) {
        const existing = byUserMap.get(activity.user.id);
        if (existing) {
          existing.count++;
        } else {
          byUserMap.set(activity.user.id, { user: activity.user, count: 1 });
        }
      }
    });

    // Group by entity type
    const byEntityTypeMap = new Map<string, number>();
    activities.forEach((activity) => {
      const entityType = activity.contactId ? 'Contact' : activity.accountId ? 'Account' : activity.dealId ? 'Deal' : 'Other';
      byEntityTypeMap.set(entityType, (byEntityTypeMap.get(entityType) || 0) + 1);
    });

    // Group by action (type)
    const byActionMap = new Map<string, number>();
    activities.forEach((activity) => {
      byActionMap.set(activity.type, (byActionMap.get(activity.type) || 0) + 1);
    });

    return {
      period,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      byUser: Array.from(byUserMap.values()),
      byEntityType: Array.from(byEntityTypeMap.entries()).map(([entityType, count]) => ({
        entityType,
        count,
      })),
      byAction: Array.from(byActionMap.entries()).map(([action, count]) => ({
        action,
        count,
      })),
    };
  })

  // Get team members for filtering
  .get('/members', async ({ user }) => {
    const members = await db.user.findMany({
      where: {
        organizationId: user.organizationId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
      },
      orderBy: { name: 'asc' },
    });

    return members;
  });
