import { Elysia } from 'elysia';
import { db } from '../db';

export const dashboardRoutes = new Elysia({ prefix: '/dashboard' })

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
      value: stage.deals.reduce((sum, d) => sum + Number(d.value || 0), 0),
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
        user: { select: { id: true, name: true, avatarUrl: true } },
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
          actualCloseDate: { gte: startOfMonth },
        },
        _sum: { value: true },
        _count: true,
      }),
      db.deal.aggregate({
        where: {
          organizationId,
          status: 'LOST',
          actualCloseDate: { gte: startOfMonth },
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
  })

  .get('/stats', async ({ user }) => {
    const organizationId = user.organizationId;

    // Get pipeline data
    const dealsByStage = await db.dealStage.findMany({
      where: { organizationId },
      include: {
        deals: {
          where: { status: 'OPEN', deletedAt: null },
          select: { id: true, value: true, probability: true },
        },
      },
      orderBy: { order: 'asc' },
    });

    // Calculate pipeline metrics
    let totalValue = 0;
    let weightedValue = 0;
    let dealCount = 0;
    const dealsByStageData = dealsByStage.map((stage) => {
      const stageValue = stage.deals.reduce((sum, d) => sum + Number(d.value || 0), 0);
      const stageWeighted = stage.deals.reduce(
        (sum, d) => sum + (Number(d.value || 0) * (stage.probability / 100)),
        0
      );
      totalValue += stageValue;
      weightedValue += stageWeighted;
      dealCount += stage.deals.length;
      return {
        stage: stage.name,
        count: stage.deals.length,
        value: stageValue,
      };
    });

    // Closing this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const endOfMonth = new Date(startOfMonth);
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);

    const closingThisMonth = await db.deal.aggregate({
      where: {
        organizationId,
        status: 'OPEN',
        expectedCloseDate: { gte: startOfMonth, lt: endOfMonth },
        deletedAt: null,
      },
      _sum: { value: true },
      _count: true,
    });

    // Performance metrics
    const [wonDeals, lostDeals, allClosedDeals] = await Promise.all([
      db.deal.aggregate({
        where: { organizationId, status: 'WON', actualCloseDate: { gte: startOfMonth } },
        _sum: { value: true },
        _count: true,
      }),
      db.deal.aggregate({
        where: { organizationId, status: 'LOST', actualCloseDate: { gte: startOfMonth } },
        _count: true,
      }),
      db.deal.findMany({
        where: { organizationId, status: { in: ['WON', 'LOST'] }, actualCloseDate: { gte: startOfMonth } },
        select: { value: true, status: true },
      }),
    ]);

    const totalClosed = wonDeals._count + lostDeals._count;
    const winRate = totalClosed > 0 ? Math.round((wonDeals._count / totalClosed) * 100) : 0;
    const avgDealSize = wonDeals._count > 0 ? (wonDeals._sum.value || 0) / wonDeals._count : 0;

    // Get stages
    const stages = dealsByStage.map((s) => ({
      id: s.id,
      name: s.name,
      probability: s.probability,
      order: s.order,
    }));

    // Get tasks
    const tasks = await db.task.findMany({
      where: {
        organizationId,
        status: { not: 'COMPLETED' },
        deletedAt: null,
      },
      include: {
        assignee: { select: { id: true, name: true } },
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: 'asc' },
      take: 20,
    });

    const formattedTasks = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description || '',
      dueDate: t.dueDate?.toISOString() || '',
      priority: (t.priority?.toLowerCase() || 'medium') as 'high' | 'medium' | 'low',
      status: t.status === 'IN_PROGRESS' ? 'in-progress' : t.status?.toLowerCase() || 'pending',
      linkedTo: t.deal
        ? { type: 'deal' as const, id: t.deal.id, name: t.deal.name }
        : t.contact
        ? { type: 'contact' as const, id: t.contact.id, name: t.contact.name }
        : t.account
        ? { type: 'account' as const, id: t.account.id, name: t.account.name }
        : { type: 'deal' as const, id: '', name: '' },
      assignee: t.assignee?.name || 'Unassigned',
      isOverdue: t.dueDate ? new Date(t.dueDate) < new Date() : false,
    }));

    // Get activities
    const activities = await db.activity.findMany({
      where: { organizationId },
      include: {
        user: { select: { id: true, name: true } },
        contact: { select: { id: true, name: true } },
        deal: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    const formattedActivities = activities.map((a) => ({
      id: a.id,
      type: (a.type?.toLowerCase() || 'note') as 'call' | 'email' | 'meeting' | 'note',
      title: a.subject || 'Activity',
      description: a.description || '',
      timestamp: a.occurredAt?.toISOString() || a.createdAt.toISOString(),
      duration: a.duration || undefined,
      outcome: a.outcome?.toLowerCase() as 'positive' | 'neutral' | 'negative' | undefined,
      linkedTo: a.deal
        ? { type: 'deal' as const, id: a.deal.id, name: a.deal.name }
        : a.contact
        ? { type: 'contact' as const, id: a.contact.id, name: a.contact.name }
        : a.account
        ? { type: 'account' as const, id: a.account.id, name: a.account.name }
        : { type: 'deal' as const, id: '', name: '' },
      contact: a.contact?.name || '',
      user: a.user?.name || 'Unknown',
    }));

    // Get at-risk alerts (stalled deals, overdue tasks)
    const stalledDeals = await db.deal.findMany({
      where: {
        organizationId,
        status: 'OPEN',
        updatedAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, // 7 days old
        deletedAt: null,
      },
      select: { id: true, name: true, updatedAt: true },
      take: 5,
    });

    const atRiskAlerts = stalledDeals.map((d) => ({
      id: `stalled-${d.id}`,
      type: 'stalled-deal' as const,
      severity: 'medium' as const,
      title: `Deal "${d.name}" is stalling`,
      description: 'No activity in over 7 days',
      linkedTo: { type: 'deal' as const, id: d.id, name: d.name },
      daysStalled: Math.floor((Date.now() - new Date(d.updatedAt).getTime()) / (24 * 60 * 60 * 1000)),
      suggestedAction: 'Schedule a follow-up call or meeting',
    }));

    return {
      pipelineMetrics: {
        totalValue,
        weightedValue,
        dealCount,
        dealsByStage: dealsByStageData,
        closingThisMonth: {
          count: closingThisMonth._count,
          value: closingThisMonth._sum.value || 0,
        },
      },
      performanceMetrics: {
        winRate,
        closeRate: winRate, // Same as win rate for now
        revenueTarget: 100000, // TODO: Make configurable
        revenueAchieved: wonDeals._sum.value || 0,
        revenueProgress: Math.round(((wonDeals._sum.value || 0) / 100000) * 100),
        dealsWon: wonDeals._count,
        dealsLost: lostDeals._count,
        avgDealSize: Math.round(avgDealSize),
        avgSalesCycle: 30, // TODO: Calculate from actual data
      },
      dealStages: stages,
      deals: [], // Deals are loaded separately on pipeline page
      tasks: formattedTasks,
      activities: formattedActivities,
      atRiskAlerts,
    };
  });

export const dashboardRoutesRaw = dashboardRoutes;
