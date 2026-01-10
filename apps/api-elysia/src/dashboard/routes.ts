import { Elysia } from 'elysia';
import { authPlugin } from '../auth/plugin';
import { db } from '../db';

export const dashboardRoutes = new Elysia({ prefix: '/dashboard' })
  .use(authPlugin)

  .get('/', async ({ user }) => {
    const organizationId = user.organizationId;

    // Get pipeline summary
    const dealsByStage = await db.dealStage.findMany({
      where: { organizationId },
      include: {
        deals: {
          where: { status: 'OPEN', deletedAt: null },
          select: { value: true },
        },
      },
      orderBy: { order: 'asc' },
    });

    const pipeline = dealsByStage.map((stage) => ({
      stageId: stage.id,
      stageName: stage.name,
      color: stage.color,
      count: stage.deals.length,
      value: stage.deals.reduce((sum, d) => sum + (d.value || 0), 0),
    }));

    // Get counts
    const [contactsCount, dealsCount, accountsCount, tasksCount] = await Promise.all([
      db.contact.count({ where: { organizationId, deletedAt: null } }),
      db.deal.count({ where: { organizationId, deletedAt: null, status: 'OPEN' } }),
      db.account.count({ where: { organizationId, deletedAt: null } }),
      db.task.count({ where: { organizationId, deletedAt: null, status: { not: 'COMPLETED' } } }),
    ]);

    // Get recent activity
    const recentActivities = await db.activity.findMany({
      where: { organizationId },
      include: {
        createdByUser: { select: { id: true, name: true, avatarUrl: true } },
        contact: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Get overdue tasks
    const overdueTasks = await db.task.findMany({
      where: {
        organizationId,
        status: { not: 'COMPLETED' },
        dueDate: { lt: new Date() },
        deletedAt: null,
      },
      include: {
        assignee: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { dueDate: 'asc' },
      take: 5,
    });

    // Won/Lost this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [wonThisMonth, lostThisMonth] = await Promise.all([
      db.deal.aggregate({
        where: {
          organizationId,
          status: 'WON',
          closedAt: { gte: startOfMonth },
        },
        _sum: { value: true },
        _count: true,
      }),
      db.deal.aggregate({
        where: {
          organizationId,
          status: 'LOST',
          closedAt: { gte: startOfMonth },
        },
        _sum: { value: true },
        _count: true,
      }),
    ]);

    return {
      pipeline,
      counts: {
        contacts: contactsCount,
        deals: dealsCount,
        accounts: accountsCount,
        tasks: tasksCount,
      },
      recentActivities,
      overdueTasks,
      thisMonth: {
        won: {
          count: wonThisMonth._count,
          value: wonThisMonth._sum.value || 0,
        },
        lost: {
          count: lostThisMonth._count,
          value: lostThisMonth._sum.value || 0,
        },
      },
    };
  })

  .get('/pipeline', async ({ user }) => {
    const dealsByStage = await db.dealStage.findMany({
      where: { organizationId: user.organizationId },
      include: {
        deals: {
          where: { status: 'OPEN', deletedAt: null },
          include: {
            contact: { select: { id: true, name: true } },
            account: { select: { id: true, name: true } },
            owner: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    return dealsByStage;
  })

  .get('/activity', async ({ user, query }) => {
    const { days = 30 } = query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const activities = await db.activity.groupBy({
      by: ['type'],
      where: {
        organizationId: user.organizationId,
        createdAt: { gte: startDate },
      },
      _count: true,
    });

    return activities;
  });
