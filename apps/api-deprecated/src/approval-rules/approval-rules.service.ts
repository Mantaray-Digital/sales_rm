import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import type { ApprovalEntity, ApprovalAction, ApprovalRule } from '@prisma/client';

export interface CreateApprovalRuleDto {
  name: string;
  entityType: ApprovalEntity;
  actionType: ApprovalAction;
  teamId?: string;
  conditions?: Record<string, any>;
  isEnabled?: boolean;
}

export interface UpdateApprovalRuleDto {
  name?: string;
  conditions?: Record<string, any>;
  isEnabled?: boolean;
}

@Injectable()
export class ApprovalRulesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: JwtPayload, includeDisabled = false) {
    const { organizationId, role, sub: userId } = user;

    // ADMIN sees all org rules, MANAGER sees org-wide + their team rules
    const where: any = {
      organizationId,
      ...(includeDisabled ? {} : { isEnabled: true }),
    };

    if (role === 'MANAGER') {
      // Get teams managed by this user
      const managedTeams = await this.prisma.team.findMany({
        where: { managerId: userId, organizationId },
        select: { id: true },
      });
      const teamIds = managedTeams.map((t) => t.id);

      where.OR = [
        { teamId: null }, // Org-wide rules
        { teamId: { in: teamIds } }, // Team-specific rules for managed teams
      ];
    }

    return this.prisma.approvalRule.findMany({
      where,
      include: {
        team: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: JwtPayload) {
    const rule = await this.prisma.approvalRule.findFirst({
      where: {
        id,
        organizationId: user.organizationId,
      },
      include: {
        team: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    if (!rule) {
      throw new NotFoundException('Approval rule not found');
    }

    return rule;
  }

  async create(dto: CreateApprovalRuleDto, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;

    // Only ADMIN and MANAGER can create rules
    if (role === 'REP') {
      throw new ForbiddenException('Only managers can create approval rules');
    }

    // MANAGER can only create rules for their teams
    if (role === 'MANAGER' && dto.teamId) {
      const isManager = await this.prisma.team.findFirst({
        where: { id: dto.teamId, managerId: userId, organizationId },
      });
      if (!isManager) {
        throw new ForbiddenException('You can only create rules for teams you manage');
      }
    }

    // MANAGER cannot create org-wide rules (teamId = null)
    if (role === 'MANAGER' && !dto.teamId) {
      throw new ForbiddenException('Only admins can create organization-wide rules');
    }

    return this.prisma.approvalRule.create({
      data: {
        organizationId,
        name: dto.name,
        entityType: dto.entityType,
        actionType: dto.actionType,
        teamId: dto.teamId,
        conditions: dto.conditions ?? Prisma.DbNull,
        isEnabled: dto.isEnabled ?? true,
        createdById: userId,
      },
      include: {
        team: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });
  }

  async update(id: string, dto: UpdateApprovalRuleDto, user: JwtPayload) {
    const rule = await this.findOne(id, user);

    // Check permission for MANAGER
    if (user.role === 'MANAGER') {
      if (rule.teamId) {
        const isManager = await this.prisma.team.findFirst({
          where: { id: rule.teamId, managerId: user.sub },
        });
        if (!isManager) {
          throw new ForbiddenException('You can only update rules for teams you manage');
        }
      } else {
        throw new ForbiddenException('Only admins can update organization-wide rules');
      }
    }

    return this.prisma.approvalRule.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.conditions !== undefined && { conditions: dto.conditions }),
        ...(dto.isEnabled !== undefined && { isEnabled: dto.isEnabled }),
      },
      include: {
        team: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });
  }

  async remove(id: string, user: JwtPayload) {
    const rule = await this.findOne(id, user);

    // Only ADMIN can delete org-wide rules
    if (!rule.teamId && user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can delete organization-wide rules');
    }

    // MANAGER can only delete their team rules
    if (user.role === 'MANAGER' && rule.teamId) {
      const isManager = await this.prisma.team.findFirst({
        where: { id: rule.teamId, managerId: user.sub },
      });
      if (!isManager) {
        throw new ForbiddenException('You can only delete rules for teams you manage');
      }
    }

    await this.prisma.approvalRule.delete({ where: { id } });
    return { success: true };
  }

  /**
   * Check if an action requires approval based on configured rules
   * Returns the matching rule if approval is required, null otherwise
   */
  async checkApprovalRequired(
    entityType: ApprovalEntity,
    actionType: ApprovalAction,
    data: Record<string, any>,
    user: JwtPayload,
  ): Promise<ApprovalRule | null> {
    // Skip approval check for ADMIN/MANAGER - they bypass approvals
    if (user.role !== 'REP') {
      return null;
    }

    const { organizationId, teamId } = user;

    // Find applicable rules (org-wide or team-specific)
    const rules = await this.prisma.approvalRule.findMany({
      where: {
        organizationId,
        entityType,
        actionType,
        isEnabled: true,
        OR: [
          { teamId: null }, // Org-wide rules
          ...(teamId ? [{ teamId }] : []), // Team-specific rules
        ],
      },
      orderBy: { createdAt: 'asc' }, // Oldest rules first for predictability
    });

    // Evaluate conditions against the data
    for (const rule of rules) {
      if (this.evaluateConditions(rule.conditions as Record<string, any> | null, data)) {
        return rule;
      }
    }

    return null;
  }

  /**
   * Evaluate rule conditions against provided data
   * Supports: gt, gte, lt, lte, eq, ne, contains, in
   */
  private evaluateConditions(
    conditions: Record<string, any> | null,
    data: Record<string, any>,
  ): boolean {
    // No conditions means rule always applies
    if (!conditions) {
      return true;
    }

    const { field, operator, value } = conditions;

    // If conditions structure is incomplete, rule applies
    if (!field || !operator) {
      return true;
    }

    const fieldValue = data[field];

    // If field doesn't exist in data, skip this rule
    if (fieldValue === undefined) {
      return false;
    }

    switch (operator) {
      case 'gt':
        return Number(fieldValue) > Number(value);
      case 'gte':
        return Number(fieldValue) >= Number(value);
      case 'lt':
        return Number(fieldValue) < Number(value);
      case 'lte':
        return Number(fieldValue) <= Number(value);
      case 'eq':
        return fieldValue === value;
      case 'ne':
        return fieldValue !== value;
      case 'contains':
        return String(fieldValue).toLowerCase().includes(String(value).toLowerCase());
      case 'in':
        return Array.isArray(value) && value.includes(fieldValue);
      default:
        return true;
    }
  }
}
