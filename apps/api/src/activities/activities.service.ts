import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityType, Outcome } from '@prisma/client';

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

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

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
   * Create a user-initiated activity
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
   * Soft delete an activity
   */
  async delete(id: string, organizationId: string) {
    await this.findOne(id, organizationId);
    return this.prisma.activity.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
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
   * Get activities for a deal
   */
  async getActivitiesForDeal(dealId: string, organizationId: string) {
    return this.prisma.activity.findMany({
      where: {
        dealId,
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
