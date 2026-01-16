import { Injectable, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions';
import { ApprovalRulesService } from '../approval-rules/approval-rules.service';
import { PendingApprovalsService } from '../pending-approvals/pending-approvals.service';
import { ActivityType, Outcome } from '@prisma/client';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

interface LogActivityParams {
  organizationId: string;
  userId: string;
  type: ActivityType;
  subject: string;
  description: string;
  dealId?: string;
  contactId?: string;
  accountId?: string;
  outcome?: Outcome;
}

interface CreateActivityParams {
  organizationId: string;
  userId: string;
  type: ActivityType;
  subject: string;
  description?: string;
  outcome?: Outcome;
  duration?: number;
  occurredAt?: Date;
  dealId?: string;
  contactId?: string;
  accountId?: string;
}

interface ListActivitiesParams {
  organizationId: string;
  type?: ActivityType[];
  dealId?: string;
  contactId?: string;
  accountId?: string;
  userId?: string;
  from?: Date;
  to?: Date;
  includeSystem?: boolean;
  includeDeleted?: boolean; // When true, only show deleted activities
  limit?: number;
  offset?: number;
}

const USER_ACTIVITY_TYPES: ActivityType[] = ['CALL', 'EMAIL', 'MEETING', 'NOTE'];

@Injectable()
export class ActivitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permissions: PermissionsService,
    @Inject(forwardRef(() => ApprovalRulesService))
    private readonly approvalRulesService: ApprovalRulesService,
    @Inject(forwardRef(() => PendingApprovalsService))
    private readonly pendingApprovalsService: PendingApprovalsService,
  ) {}

  /**
   * Log an activity
   */
  async log(params: LogActivityParams) {
    return this.prisma.activity.create({
      data: {
        organizationId: params.organizationId,
        userId: params.userId,
        type: params.type,
        subject: params.subject,
        description: params.description,
        dealId: params.dealId,
        contactId: params.contactId,
        accountId: params.accountId,
        outcome: params.outcome,
        occurredAt: new Date(),
      },
    });
  }

  /**
   * Create a user-initiated activity (internal use - no approval check)
   */
  async create(params: CreateActivityParams) {
    return this.prisma.activity.create({
      data: {
        organizationId: params.organizationId,
        userId: params.userId,
        type: params.type,
        subject: params.subject,
        description: params.description || '',
        outcome: params.outcome,
        duration: params.duration,
        occurredAt: params.occurredAt || new Date(),
        dealId: params.dealId,
        contactId: params.contactId,
        accountId: params.accountId,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        deal: { select: { id: true, name: true } },
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
      },
    });
  }

  /**
   * Create a user-initiated activity with approval check
   */
  async createWithApproval(params: CreateActivityParams, user: JwtPayload) {
    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'ACTIVITY',
      'CREATE',
      params,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'ACTIVITY',
        actionType: 'CREATE',
        payload: params,
        user,
      });
    }

    return this.create(params);
  }

  /**
   * Find a single activity by ID
   */
  async findOne(id: string, organizationId: string) {
    const activity = await this.prisma.activity.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        deal: { select: { id: true, name: true } },
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
      },
    });
    if (!activity) {
      throw new NotFoundException('Activity not found');
    }
    return activity;
  }

  /**
   * Update an activity
   */
  async update(
    id: string,
    organizationId: string,
    data: Partial<CreateActivityParams>,
  ) {
    await this.findOne(id, organizationId);
    return this.prisma.activity.update({
      where: { id },
      data: {
        ...(data.subject && { subject: data.subject }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.outcome && { outcome: data.outcome }),
        ...(data.duration !== undefined && { duration: data.duration }),
        ...(data.occurredAt && { occurredAt: data.occurredAt }),
        editedAt: new Date(), // Track when user edited the activity
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        deal: { select: { id: true, name: true } },
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
      },
    });
  }

  /**
   * Soft delete an activity (internal use - no approval check)
   */
  async delete(id: string, organizationId: string) {
    await this.findOne(id, organizationId);
    return this.prisma.activity.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Delete an activity with approval check
   */
  async deleteWithApproval(id: string, user: JwtPayload) {
    const activity = await this.findOne(id, user.organizationId);

    // Check delete permission
    await this.permissions.requirePermission(
      user.sub,
      'activities.delete',
      activity.userId,
    );

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'ACTIVITY',
      'DELETE',
      activity,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'ACTIVITY',
        entityId: id,
        actionType: 'DELETE',
        payload: {},
        previousData: activity as unknown as Record<string, any>,
        user,
      });
    }

    return this.delete(id, user.organizationId);
  }

  /**
   * List activities with filters
   */
  async list(params: ListActivitiesParams) {
    const where: {
      organizationId: string;
      deletedAt?: null | { not: null };
      type?: { in: ActivityType[] };
      dealId?: string;
      contactId?: string;
      accountId?: string;
      userId?: string;
      occurredAt?: { gte?: Date; lte?: Date };
    } = {
      organizationId: params.organizationId,
    };

    // Handle deleted filter
    if (params.includeDeleted) {
      where.deletedAt = { not: null }; // Only deleted activities
    } else {
      where.deletedAt = null; // Only non-deleted activities
    }

    if (params.type?.length) {
      where.type = { in: params.type };
    } else if (params.includeSystem === false) {
      where.type = { in: USER_ACTIVITY_TYPES };
    }

    if (params.dealId) where.dealId = params.dealId;
    if (params.contactId) where.contactId = params.contactId;
    if (params.accountId) where.accountId = params.accountId;
    if (params.userId) where.userId = params.userId;

    if (params.from || params.to) {
      where.occurredAt = {};
      if (params.from) where.occurredAt.gte = params.from;
      if (params.to) where.occurredAt.lte = params.to;
    }

    const [activities, total] = await Promise.all([
      this.prisma.activity.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          deal: { select: { id: true, name: true } },
          contact: { select: { id: true, name: true } },
          account: { select: { id: true, name: true } },
        },
        orderBy: { occurredAt: 'desc' },
        take: params.limit || 20,
        skip: params.offset || 0,
      }),
      this.prisma.activity.count({ where }),
    ]);

    return { data: activities, total };
  }

  /**
   * Log deal created
   */
  async logDealCreated(
    organizationId: string,
    userId: string,
    dealId: string,
    dealName: string,
    value: number,
  ) {
    return this.log({
      organizationId,
      userId,
      type: 'DEAL_CREATED',
      subject: 'Deal Created',
      description: `Created deal "${dealName}" with value $${value.toLocaleString()}`,
      dealId,
      outcome: 'NEUTRAL',
    });
  }

  /**
   * Log stage change
   */
  async logStageChange(
    organizationId: string,
    userId: string,
    dealId: string,
    dealName: string,
    fromStage: string,
    toStage: string,
  ) {
    return this.log({
      organizationId,
      userId,
      type: 'STAGE_CHANGE',
      subject: 'Stage Changed',
      description: `Moved "${dealName}" from ${fromStage} to ${toStage}`,
      dealId,
      outcome: 'NEUTRAL',
    });
  }

  /**
   * Log value change
   */
  async logValueChange(
    organizationId: string,
    userId: string,
    dealId: string,
    dealName: string,
    oldValue: number,
    newValue: number,
    context?: string,
  ) {
    const change = newValue > oldValue ? 'increased' : 'decreased';
    const contextStr = context ? ` (${context})` : '';
    return this.log({
      organizationId,
      userId,
      type: 'VALUE_CHANGE',
      subject: 'Value Changed',
      description: `Deal value ${change} from $${oldValue.toLocaleString()} to $${newValue.toLocaleString()}${contextStr}`,
      dealId,
      outcome: newValue > oldValue ? 'POSITIVE' : 'NEGATIVE',
    });
  }

  /**
   * Log deal won
   */
  async logDealWon(
    organizationId: string,
    userId: string,
    dealId: string,
    dealName: string,
    value: number,
    reason?: string,
    notes?: string,
  ) {
    let description = `Deal "${dealName}" won for $${value.toLocaleString()}`;
    if (reason) description += `. Reason: ${reason}`;
    if (notes) description += `. Notes: ${notes}`;

    return this.log({
      organizationId,
      userId,
      type: 'DEAL_WON',
      subject: 'Deal Won',
      description,
      dealId,
      outcome: 'POSITIVE',
    });
  }

  /**
   * Log deal lost
   */
  async logDealLost(
    organizationId: string,
    userId: string,
    dealId: string,
    dealName: string,
    value: number,
    reason?: string,
    notes?: string,
  ) {
    let description = `Deal "${dealName}" lost (value was $${value.toLocaleString()})`;
    if (reason) description += `. Reason: ${reason}`;
    if (notes) description += `. Notes: ${notes}`;

    return this.log({
      organizationId,
      userId,
      type: 'DEAL_LOST',
      subject: 'Deal Lost',
      description,
      dealId,
      outcome: 'NEGATIVE',
    });
  }

  /**
   * Log deal reopened
   */
  async logDealReopened(
    organizationId: string,
    userId: string,
    dealId: string,
    dealName: string,
    previousStatus: string,
    newStageName: string,
  ) {
    return this.log({
      organizationId,
      userId,
      type: 'DEAL_REOPENED',
      subject: 'Deal Reopened',
      description: `Reopened deal "${dealName}" from ${previousStatus.toLowerCase()} status, placed in ${newStageName}`,
      dealId,
      outcome: 'NEUTRAL',
    });
  }

  /**
   * Get activities for a deal (includes all for full history with deletedAt/editedAt)
   */
  async getActivitiesForDeal(dealId: string, organizationId: string, includeDeleted = true) {
    return this.prisma.activity.findMany({
      where: {
        dealId,
        organizationId,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        contact: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { occurredAt: 'desc' },
    });
  }

  /**
   * Get recent activities for an organization
   */
  async getRecentActivities(organizationId: string, limit = 20) {
    return this.prisma.activity.findMany({
      where: {
        organizationId,
        deletedAt: null,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        deal: {
          select: {
            id: true,
            name: true,
          },
        },
        contact: {
          select: {
            id: true,
            name: true,
          },
        },
        account: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { occurredAt: 'desc' },
      take: limit,
    });
  }
}
