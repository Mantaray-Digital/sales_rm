import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

export interface TeamActivityQueryDto {
  page?: number;
  limit?: number;
  userId?: string;
  entityType?: string;
  action?: string;
  dateFrom?: string;
  dateTo?: string;
}

@Injectable()
export class TeamActivityService {
  constructor(private readonly prisma: PrismaService) {}

  async getTeamActivity(user: JwtPayload, query: TeamActivityQueryDto) {
    const { organizationId, role, sub: userId } = user;

    // Only ADMIN and MANAGER can view team activity
    if (role === 'REP') {
      throw new ForbiddenException('Only managers can view team activity');
    }

    const {
      page = 1,
      limit = 50,
      userId: filterUserId,
      entityType,
      action,
      dateFrom,
      dateTo,
    } = query;

    // Build user filter based on role
    let userFilter: any = {};
    if (role === 'MANAGER') {
      const teams = await this.prisma.team.findMany({
        where: { managerId: userId, organizationId },
        include: { members: { select: { id: true } } },
      });
      const memberIds = teams.flatMap((t) => t.members.map((m) => m.id));
      userFilter = { userId: { in: [...memberIds, userId] } };
    }
    // ADMIN sees all org activity

    const where: any = {
      organizationId,
      ...userFilter,
      ...(filterUserId && { userId: filterUserId }),
      ...(entityType && { entityType }),
      ...(action && { action }),
    };

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, avatarUrl: true, role: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getActivitySummary(user: JwtPayload, period: 'day' | 'week' | 'month' = 'week') {
    const { organizationId, role, sub: userId } = user;

    if (role === 'REP') {
      throw new ForbiddenException('Only managers can view team activity');
    }

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    switch (period) {
      case 'day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
    }

    // Build user filter
    let userFilter: any = {};
    if (role === 'MANAGER') {
      const teams = await this.prisma.team.findMany({
        where: { managerId: userId, organizationId },
        include: { members: { select: { id: true } } },
      });
      const memberIds = teams.flatMap((t) => t.members.map((m) => m.id));
      userFilter = { userId: { in: [...memberIds, userId] } };
    }

    const where = {
      organizationId,
      ...userFilter,
      createdAt: { gte: startDate },
    };

    // Get activity by user
    const activityByUser = await this.prisma.auditLog.groupBy({
      by: ['userId'],
      where,
      _count: { id: true },
    });

    // Get activity by entity type
    const activityByEntity = await this.prisma.auditLog.groupBy({
      by: ['entityType'],
      where,
      _count: { id: true },
    });

    // Get activity by action
    const activityByAction = await this.prisma.auditLog.groupBy({
      by: ['action'],
      where,
      _count: { id: true },
    });

    // Get user names for the summary
    const userIds = activityByUser.map((a) => a.userId);
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, avatarUrl: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    return {
      period,
      startDate,
      endDate: now,
      byUser: activityByUser.map((a) => ({
        user: userMap.get(a.userId),
        count: a._count.id,
      })),
      byEntityType: activityByEntity.map((a) => ({
        entityType: a.entityType,
        count: a._count.id,
      })),
      byAction: activityByAction.map((a) => ({
        action: a.action,
        count: a._count.id,
      })),
    };
  }

  async getTeamMembers(user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;

    if (role === 'REP') {
      throw new ForbiddenException('Only managers can view team members');
    }

    if (role === 'MANAGER') {
      const teams = await this.prisma.team.findMany({
        where: { managerId: userId, organizationId },
        include: {
          members: {
            select: { id: true, name: true, email: true, avatarUrl: true, role: true },
          },
        },
      });
      return teams.flatMap((t) => t.members);
    }

    // ADMIN gets all users
    return this.prisma.user.findMany({
      where: { organizationId, deletedAt: null },
      select: { id: true, name: true, email: true, avatarUrl: true, role: true },
    });
  }
}
