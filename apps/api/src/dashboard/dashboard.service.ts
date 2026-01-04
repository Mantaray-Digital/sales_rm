import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardStatsDto } from './dto/dashboard-stats.dto';
import { DealStatus, Temperature, Priority } from '@prisma/client';

interface JwtPayload {
  sub: string;
  email: string;
  organizationId: string;
  role: string;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(user: JwtPayload): Promise<DashboardStatsDto> {
    const { organizationId, role, sub: userId } = user;

    // Build where clause based on role
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Fetch all data in parallel
    const [
      deals,
      dealStages,
      wonDeals,
      lostDeals,
      tasks,
      activities,
      atRiskDeals,
    ] = await Promise.all([
      this.prisma.deal.findMany({
        where: {
          ...where,
          status: DealStatus.OPEN,
        },
        include: {
          contact: {
            select: { name: true },
          },
          account: {
            select: { name: true },
          },
          owner: {
            select: { name: true },
          },
          stage: {
            select: { name: true, probability: true },
          },
        },
        orderBy: {
          updatedAt: 'desc',
        },
      }),
      this.prisma.dealStage.findMany({
        where: { organizationId },
        orderBy: { order: 'asc' },
      }),
      this.prisma.deal.findMany({
        where: {
          ...where,
          status: DealStatus.WON,
          actualCloseDate: {
            gte: this.getStartOfPeriod('month'),
          },
        },
        select: { value: true },
      }),
      this.prisma.deal.findMany({
        where: {
          ...where,
          status: DealStatus.LOST,
          actualCloseDate: {
            gte: this.getStartOfPeriod('month'),
          },
        },
      }),
      this.prisma.task.findMany({
        where: {
          organizationId,
          ...(role === 'REP' && { assigneeId: userId }),
          status: { not: 'COMPLETED' },
        },
        include: {
          contact: { select: { name: true } },
          account: { select: { name: true } },
          deal: { select: { name: true } },
          assignee: { select: { name: true } },
        },
        orderBy: { dueDate: 'asc' },
        take: 10,
      }),
      this.prisma.activity.findMany({
        where: {
          organizationId,
          ...(role === 'REP' && { userId }),
        },
        include: {
          contact: { select: { name: true } },
          account: { select: { name: true } },
          deal: { select: { name: true } },
          user: { select: { name: true } },
        },
        orderBy: { occurredAt: 'desc' },
        take: 10,
      }),
      this.prisma.deal.findMany({
        where: {
          ...where,
          status: DealStatus.OPEN,
          lastActivityAt: {
            lte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
          },
        },
        include: {
          contact: { select: { name: true } },
          account: { select: { name: true } },
        },
      }),
    ]);

    // Calculate pipeline metrics
    const totalValue = deals.reduce(
      (sum, deal) => sum + Number(deal.value),
      0
    );
    const weightedValue = deals.reduce(
      (sum, deal) => sum + Number(deal.weightedValue),
      0
    );

    const dealsByStage = dealStages.map((stage) => {
      const stageDeals = deals.filter((d) => d.stageId === stage.id);
      return {
        stage: stage.name,
        count: stageDeals.length,
        value: stageDeals.reduce((sum, d) => sum + Number(d.value), 0),
      };
    });

    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const closingThisMonth = deals.filter(
      (d) => new Date(d.expectedCloseDate) <= endOfMonth
    );

    // Calculate performance metrics
    const revenueAchieved = wonDeals.reduce(
      (sum, deal) => sum + Number(deal.value),
      0
    );
    const revenueTarget = 150000; // TODO: Get from org settings
    const revenueProgress = Math.round(
      (revenueAchieved / revenueTarget) * 100
    );
    const dealsWon = wonDeals.length;
    const dealsLost = lostDeals.length;
    const totalClosed = dealsWon + dealsLost;
    const winRate = totalClosed > 0 ? Math.round((dealsWon / totalClosed) * 100) : 0;

    // Transform deals
    const transformedDeals = deals.slice(0, 10).map((deal) => ({
      id: deal.id,
      title: deal.name,
      value: Number(deal.value),
      stage: deal.stage.name,
      probability: deal.stage.probability,
      temperature: deal.temperature.toLowerCase() as 'hot' | 'warm' | 'cold',
      priority: deal.priority.toLowerCase() as 'high' | 'medium' | 'low',
      closeDate: deal.expectedCloseDate.toISOString(),
      contact: deal.contact.name,
      account: deal.account.name,
      owner: deal.owner.name,
      lastActivity: deal.lastActivityAt?.toISOString() || deal.updatedAt.toISOString(),
      daysInStage: Math.floor(
        (Date.now() - deal.updatedAt.getTime()) / (1000 * 60 * 60 * 24)
      ),
    }));

    // Transform tasks
    const transformedTasks = tasks.map((task) => {
      const isOverdue = new Date(task.dueDate) < new Date();
      const linkedTo = task.dealId
        ? { type: 'deal' as const, id: task.dealId, name: task.deal!.name }
        : task.contactId
        ? { type: 'contact' as const, id: task.contactId, name: task.contact!.name }
        : { type: 'account' as const, id: task.accountId!, name: task.account!.name };

      return {
        id: task.id,
        title: task.title,
        description: task.description || '',
        dueDate: task.dueDate.toISOString(),
        priority: task.priority.toLowerCase() as 'high' | 'medium' | 'low',
        status: task.status === 'TODO' ? 'pending' as const : task.status === 'IN_PROGRESS' ? 'in-progress' as const : 'completed' as const,
        linkedTo,
        assignee: task.assignee.name,
        isOverdue,
      };
    });

    // Transform activities
    const transformedActivities = activities.map((activity) => {
      const linkedTo = activity.dealId
        ? { type: 'deal' as const, id: activity.dealId, name: activity.deal!.name }
        : activity.contactId
        ? { type: 'contact' as const, id: activity.contactId, name: activity.contact!.name }
        : { type: 'account' as const, id: activity.accountId!, name: activity.account!.name };

      return {
        id: activity.id,
        type: activity.type.toLowerCase() as 'call' | 'email' | 'meeting' | 'note',
        title: activity.subject,
        description: activity.description,
        timestamp: activity.occurredAt.toISOString(),
        duration: activity.duration || undefined,
        outcome: activity.outcome ? activity.outcome.toLowerCase() as 'positive' | 'neutral' | 'negative' : undefined,
        linkedTo,
        contact: activity.contact?.name || '',
        user: activity.user.name,
      };
    });

    // Transform at-risk alerts
    const atRiskAlerts = [];

    // Stalled deals
    for (const deal of atRiskDeals) {
      const daysStalled = Math.floor(
        (Date.now() - (deal.lastActivityAt?.getTime() || deal.updatedAt.getTime())) /
          (1000 * 60 * 60 * 24)
      );

      atRiskAlerts.push({
        id: `alert-stalled-${deal.id}`,
        type: 'stalled-deal' as const,
        severity: daysStalled > 21 ? 'high' as const : 'medium' as const,
        title: `Deal stalled for ${daysStalled} days`,
        description: `${deal.name} has had no activity`,
        linkedTo: {
          type: 'deal' as const,
          id: deal.id,
          name: deal.name,
        },
        daysStalled,
        suggestedAction: 'Schedule re-engagement call',
      });
    }

    // Overdue tasks
    const overdueTasks = transformedTasks.filter((t) => t.isOverdue);
    if (overdueTasks.length > 0) {
      atRiskAlerts.push({
        id: `alert-overdue-tasks`,
        type: 'overdue-task' as const,
        severity: 'high' as const,
        title: `${overdueTasks.length} tasks overdue`,
        description: `Tasks are past due and need attention`,
        taskCount: overdueTasks.length,
        suggestedAction: 'Complete or reschedule tasks',
      });
    }

    return {
      pipelineMetrics: {
        totalValue,
        weightedValue,
        dealCount: deals.length,
        dealsByStage,
        closingThisMonth: {
          count: closingThisMonth.length,
          value: closingThisMonth.reduce(
            (sum, d) => sum + Number(d.value),
            0
          ),
        },
      },
      performanceMetrics: {
        winRate,
        closeRate: 0, // TODO: Calculate from conversion funnel
        revenueTarget,
        revenueAchieved,
        revenueProgress,
        dealsWon,
        dealsLost,
        avgDealSize: dealsWon > 0 ? Math.round(revenueAchieved / dealsWon) : 0,
        avgSalesCycle: 28, // TODO: Calculate from actual data
      },
      dealStages: dealStages.map((s) => ({
        id: s.id,
        name: s.name,
        probability: s.probability,
        order: s.order,
      })),
      deals: transformedDeals,
      tasks: transformedTasks,
      activities: transformedActivities,
      atRiskAlerts,
    };
  }

  private async buildWhereClause(
    organizationId: string,
    role: string,
    userId: string
  ) {
    const baseWhere: any = {
      organizationId,
      deletedAt: null,
    };

    if (role === 'REP') {
      baseWhere.ownerId = userId;
    } else if (role === 'MANAGER') {
      // Get team member IDs
      const teams = await this.prisma.team.findMany({
        where: {
          organizationId,
          managerId: userId,
          deletedAt: null,
        },
        include: {
          members: {
            select: { id: true },
          },
        },
      });

      const teamMemberIds = teams.flatMap((team) =>
        team.members.map((member) => member.id)
      );

      baseWhere.ownerId = {
        in: [...teamMemberIds, userId],
      };
    }
    // ADMIN sees all org data (no additional filter)

    return baseWhere;
  }

  private getStartOfPeriod(period: 'month' | 'quarter'): Date {
    const now = new Date();
    if (period === 'month') {
      return new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      const quarter = Math.floor(now.getMonth() / 3);
      return new Date(now.getFullYear(), quarter * 3, 1);
    }
  }
}
