import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions';
import { ApprovalRulesService } from '../approval-rules/approval-rules.service';
import { PendingApprovalsService } from '../pending-approvals/pending-approvals.service';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';
import { QueryDealDto } from './dto/query-deal.dto';
import { MoveDealDto } from './dto/move-deal.dto';
import { CloseDealDto } from './dto/close-deal.dto';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { Decimal } from '@prisma/client/runtime/library';
import { ActivitiesService } from '../activities/activities.service';

@Injectable()
export class DealsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permissions: PermissionsService,
    private readonly activitiesService: ActivitiesService,
    private readonly approvalRulesService: ApprovalRulesService,
    private readonly pendingApprovalsService: PendingApprovalsService,
  ) {}

  /**
   * Build where clause with role-based scoping
   */
  private async buildWhereClause(
    organizationId: string,
    role: string,
    userId: string,
  ) {
    const baseWhere: any = {
      organizationId,
    };

    // Role-based scoping
    if (role === 'REP') {
      baseWhere.ownerId = userId;
    } else if (role === 'MANAGER') {
      // Get team member IDs
      const teams = await this.prisma.team.findMany({
        where: {
          organizationId,
          managerId: userId,
        },
        include: {
          members: {
            select: { id: true },
          },
        },
      });

      const teamMemberIds = teams.flatMap((team) =>
        team.members.map((m) => m.id),
      );
      baseWhere.ownerId = {
        in: [...teamMemberIds, userId],
      };
    }
    // ADMIN sees all org data (no additional filter)

    return baseWhere;
  }

  /**
   * Calculate weighted value based on deal value and probability
   */
  private calculateWeightedValue(value: number, probability: number): number {
    return (value * probability) / 100;
  }

  /**
   * Find all deals with pagination and filtering
   */
  async findAll(user: JwtPayload, query: QueryDealDto) {
    const { organizationId, role, sub: userId } = user;
    const {
      page = 1,
      limit = 50,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      stageId,
      status,
      contactId,
      accountId,
      ownerId,
      priority,
      temperature,
    } = query;

    const where = await this.buildWhereClause(organizationId, role, userId);

    // Apply filters
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { contact: { name: { contains: search, mode: 'insensitive' } } },
        { account: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    if (stageId) {
      where.stageId = stageId;
    }

    if (status) {
      // Support comma-separated statuses (e.g., "WON,LOST")
      const statuses = status.split(',').map((s) => s.trim());
      if (statuses.length === 1) {
        where.status = statuses[0];
      } else {
        where.status = { in: statuses };
      }
    }

    if (contactId) {
      where.contactId = contactId;
    }

    if (accountId) {
      where.accountId = accountId;
    }

    if (ownerId) {
      where.ownerId = ownerId;
    }

    if (priority) {
      where.priority = priority;
    }

    if (temperature) {
      where.temperature = temperature;
    }

    // Execute query with pagination
    const [data, total] = await Promise.all([
      this.prisma.deal.findMany({
        where,
        include: {
          stage: {
            select: {
              id: true,
              name: true,
              probability: true,
              color: true,
              order: true,
            },
          },
          contact: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
          account: {
            select: {
              id: true,
              name: true,
            },
          },
          owner: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
          wonReason: {
            select: {
              id: true,
              name: true,
            },
          },
          lostReason: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.deal.count({ where }),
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

  /**
   * Find deals grouped by stage (for kanban view)
   */
  async findByStage(user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Only show open deals in pipeline
    where.status = 'OPEN';

    // Get all stages for the organization
    const stages = await this.prisma.dealStage.findMany({
      where: { organizationId },
      orderBy: { order: 'asc' },
    });

    // Get deals grouped by stage
    const deals = await this.prisma.deal.findMany({
      where,
      include: {
        stage: {
          select: {
            id: true,
            name: true,
            probability: true,
            color: true,
            order: true,
          },
        },
        contact: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
        account: {
          select: {
            id: true,
            name: true,
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Group deals by stage
    const dealsByStage = stages.map((stage) => {
      const stageDeals = deals.filter((d) => d.stageId === stage.id);
      const totalValue = stageDeals.reduce(
        (sum, d) => sum + Number(d.value),
        0,
      );
      const weightedValue = stageDeals.reduce(
        (sum, d) => sum + Number(d.weightedValue),
        0,
      );

      return {
        stage,
        deals: stageDeals,
        count: stageDeals.length,
        totalValue,
        weightedValue,
      };
    });

    return dealsByStage;
  }

  /**
   * Find one deal by ID
   */
  async findOne(id: string, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    const deal = await this.prisma.deal.findFirst({
      where: {
        ...where,
        id,
      },
      include: {
        stage: true,
        contact: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            title: true,
            avatarUrl: true,
          },
        },
        account: {
          select: {
            id: true,
            name: true,
            industry: true,
            website: true,
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
        leadSource: {
          select: {
            id: true,
            name: true,
          },
        },
        lostReason: true,
        wonReason: true,
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        tasks: {
          where: {
            status: {
              not: 'COMPLETED',
            },
          },
          orderBy: { dueDate: 'asc' },
          take: 5,
        },
      },
    });

    if (!deal) {
      throw new NotFoundException('Deal not found');
    }

    return deal;
  }

  /**
   * Create a new deal
   */
  async create(createDealDto: CreateDealDto, user: JwtPayload) {
    const { organizationId, sub: userId } = user;
    const { stageId, expectedCloseDate, tagIds, ...dealData } = createDealDto;

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'DEAL',
      'CREATE',
      createDealDto,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'DEAL',
        actionType: 'CREATE',
        payload: createDealDto,
        user,
      });
    }

    // Get stage to calculate weighted value
    const stage = await this.prisma.dealStage.findFirst({
      where: {
        id: stageId,
        organizationId,
      },
    });

    if (!stage) {
      throw new NotFoundException('Stage not found');
    }

    // Calculate probability and weighted value
    const probability = createDealDto.probability ?? stage.probability;
    const weightedValue = this.calculateWeightedValue(
      createDealDto.value,
      probability,
    );

    const deal = await this.prisma.deal.create({
      data: {
        ...dealData,
        stageId,
        expectedCloseDate: new Date(expectedCloseDate),
        organizationId,
        ownerId: userId,
        probability,
        weightedValue: new Decimal(weightedValue),
        createdBy: userId,
        updatedBy: userId,
        ...(tagIds && tagIds.length > 0
          ? {
              tags: {
                create: tagIds.map((tagId) => ({ tagId })),
              },
            }
          : {}),
      },
      include: {
        stage: {
          select: {
            id: true,
            name: true,
            probability: true,
            color: true,
          },
        },
        contact: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        account: {
          select: {
            id: true,
            name: true,
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Log deal creation activity
    await this.activitiesService.logDealCreated(
      organizationId,
      userId,
      deal.id,
      deal.name,
      createDealDto.value,
    );

    return deal;
  }

  /**
   * Update a deal
   */
  async update(id: string, updateDealDto: UpdateDealDto, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if deal exists and user has access
    const existingDeal = await this.prisma.deal.findFirst({
      where: {
        ...where,
        id,
      },
      include: {
        stage: true,
      },
    });

    if (!existingDeal) {
      throw new NotFoundException('Deal not found');
    }

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'DEAL',
      'UPDATE',
      updateDealDto,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'DEAL',
        entityId: id,
        actionType: 'UPDATE',
        payload: updateDealDto,
        previousData: existingDeal as unknown as Record<string, any>,
        user,
      });
    }

    // Calculate weighted value if value or probability changed
    let weightedValue = existingDeal.weightedValue;
    const oldValue = Number(existingDeal.value);
    const newValue = updateDealDto.value ?? oldValue;
    const newProbability =
      updateDealDto.probability ?? existingDeal.probability;

    if (updateDealDto.value || updateDealDto.probability) {
      weightedValue = new Decimal(
        this.calculateWeightedValue(newValue, newProbability),
      );
    }

    const deal = await this.prisma.deal.update({
      where: { id },
      data: {
        ...updateDealDto,
        weightedValue,
        updatedBy: userId,
      },
      include: {
        stage: {
          select: {
            id: true,
            name: true,
            probability: true,
            color: true,
          },
        },
        contact: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        account: {
          select: {
            id: true,
            name: true,
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Log value change if value was updated
    if (updateDealDto.value && updateDealDto.value !== oldValue) {
      await this.activitiesService.logValueChange(
        organizationId,
        userId,
        deal.id,
        deal.name,
        oldValue,
        updateDealDto.value,
      );
    }

    return deal;
  }

  /**
   * Move deal to a different stage
   */
  async move(id: string, moveDealDto: MoveDealDto, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if deal exists and user has access
    const existingDeal = await this.prisma.deal.findFirst({
      where: {
        ...where,
        id,
      },
      include: {
        stage: {
          select: { name: true },
        },
      },
    });

    if (!existingDeal) {
      throw new NotFoundException('Deal not found');
    }

    // Get the target stage
    const targetStage = await this.prisma.dealStage.findFirst({
      where: {
        id: moveDealDto.stageId,
        organizationId,
      },
    });

    if (!targetStage) {
      throw new NotFoundException('Stage not found');
    }

    // Calculate new probability and weighted value
    const probability = moveDealDto.probability ?? targetStage.probability;
    const weightedValue = this.calculateWeightedValue(
      Number(existingDeal.value),
      probability,
    );

    const deal = await this.prisma.deal.update({
      where: { id },
      data: {
        stageId: moveDealDto.stageId,
        probability,
        weightedValue: new Decimal(weightedValue),
        updatedBy: userId,
      },
      include: {
        stage: {
          select: {
            id: true,
            name: true,
            probability: true,
            color: true,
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
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Log stage change activity
    if (existingDeal.stageId !== moveDealDto.stageId) {
      await this.activitiesService.logStageChange(
        organizationId,
        userId,
        deal.id,
        deal.name,
        existingDeal.stage?.name || 'Unknown',
        targetStage.name,
      );
    }

    return deal;
  }

  /**
   * Close deal as won or lost
   */
  async close(id: string, closeDealDto: CloseDealDto, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if deal exists and user has access
    const existingDeal = await this.prisma.deal.findFirst({
      where: {
        ...where,
        id,
      },
    });

    if (!existingDeal) {
      throw new NotFoundException('Deal not found');
    }

    // Check close permission
    await this.permissions.requirePermission(
      userId,
      'deals.close',
      existingDeal.ownerId,
    );

    if (existingDeal.status !== 'OPEN') {
      throw new BadRequestException('Deal is already closed');
    }

    // Validate status is either WON or LOST
    if (closeDealDto.status !== 'WON' && closeDealDto.status !== 'LOST') {
      throw new BadRequestException('Status must be WON or LOST');
    }

    const oldValue = Number(existingDeal.value);
    const finalValue = closeDealDto.value ?? oldValue;

    const updateData: any = {
      status: closeDealDto.status,
      actualCloseDate: closeDealDto.closeDate
        ? new Date(closeDealDto.closeDate)
        : new Date(),
      updatedBy: userId,
    };

    // Update value if provided
    if (closeDealDto.value !== undefined) {
      updateData.value = closeDealDto.value;
    }

    // Set probability to 100 for won, 0 for lost
    if (closeDealDto.status === 'WON') {
      updateData.probability = 100;
      updateData.weightedValue = new Decimal(finalValue);
      if (closeDealDto.reasonId) {
        updateData.wonReasonId = closeDealDto.reasonId;
      }
    } else {
      updateData.probability = 0;
      updateData.weightedValue = new Decimal(0);
      if (closeDealDto.reasonId) {
        updateData.lostReasonId = closeDealDto.reasonId;
      }
    }

    const deal = await this.prisma.deal.update({
      where: { id },
      data: updateData,
      include: {
        stage: {
          select: {
            id: true,
            name: true,
            probability: true,
            color: true,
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
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        wonReason: true,
        lostReason: true,
      },
    });

    // Log value change if value was modified
    if (closeDealDto.value !== undefined && closeDealDto.value !== oldValue) {
      await this.activitiesService.logValueChange(
        organizationId,
        userId,
        deal.id,
        deal.name,
        oldValue,
        closeDealDto.value,
        'on closure',
      );
    }

    // Get reason name for activity logging
    let reasonName: string | undefined;
    if (closeDealDto.reasonId) {
      if (closeDealDto.status === 'WON') {
        const reason = await this.prisma.wonReason.findUnique({
          where: { id: closeDealDto.reasonId },
        });
        reasonName = reason?.name;
      } else {
        const reason = await this.prisma.lostReason.findUnique({
          where: { id: closeDealDto.reasonId },
        });
        reasonName = reason?.name;
      }
    }

    // Log won/lost activity
    if (closeDealDto.status === 'WON') {
      await this.activitiesService.logDealWon(
        organizationId,
        userId,
        deal.id,
        deal.name,
        finalValue,
        reasonName,
        closeDealDto.notes,
      );
    } else {
      await this.activitiesService.logDealLost(
        organizationId,
        userId,
        deal.id,
        deal.name,
        finalValue,
        reasonName,
        closeDealDto.notes,
      );
    }

    return deal;
  }

  /**
   * Get won reasons for organization
   */
  async getWonReasons(user: JwtPayload) {
    const { organizationId } = user;
    return this.prisma.wonReason.findMany({
      where: { organizationId },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Get lost reasons for organization
   */
  async getLostReasons(user: JwtPayload) {
    const { organizationId } = user;
    return this.prisma.lostReason.findMany({
      where: { organizationId },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Soft delete a deal
   */
  async remove(id: string, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if deal exists and user has access
    const existingDeal = await this.prisma.deal.findFirst({
      where: {
        ...where,
        id,
      },
    });

    if (!existingDeal) {
      throw new NotFoundException('Deal not found');
    }

    // Check delete permission
    await this.permissions.requirePermission(
      userId,
      'deals.delete',
      existingDeal.ownerId,
    );

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'DEAL',
      'DELETE',
      existingDeal,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'DEAL',
        entityId: id,
        actionType: 'DELETE',
        payload: {},
        previousData: existingDeal as unknown as Record<string, any>,
        user,
      });
    }

    await this.prisma.deal.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedBy: userId,
      },
    });

    return { message: 'Deal deleted successfully' };
  }

  /**
   * Reopen a closed deal
   */
  async reopen(
    id: string,
    stageId: string | undefined,
    user: JwtPayload,
  ) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if deal exists and user has access
    const existingDeal = await this.prisma.deal.findFirst({
      where: {
        ...where,
        id,
      },
    });

    if (!existingDeal) {
      throw new NotFoundException('Deal not found');
    }

    if (existingDeal.status === 'OPEN') {
      throw new BadRequestException('Deal is already open');
    }

    const previousStatus = existingDeal.status;

    // Get target stage - use provided stageId or get the first stage
    let targetStage;
    if (stageId) {
      targetStage = await this.prisma.dealStage.findFirst({
        where: {
          id: stageId,
          organizationId,
        },
      });
      if (!targetStage) {
        throw new NotFoundException('Stage not found');
      }
    } else {
      // Get the first stage (lowest order)
      targetStage = await this.prisma.dealStage.findFirst({
        where: { organizationId },
        orderBy: { order: 'asc' },
      });
      if (!targetStage) {
        throw new NotFoundException('No stages found');
      }
    }

    // Calculate new weighted value based on stage probability
    const probability = targetStage.probability;
    const weightedValue = this.calculateWeightedValue(
      Number(existingDeal.value),
      probability,
    );

    const deal = await this.prisma.deal.update({
      where: { id },
      data: {
        status: 'OPEN',
        stageId: targetStage.id,
        probability,
        weightedValue: new Decimal(weightedValue),
        actualCloseDate: null,
        wonReasonId: null,
        lostReasonId: null,
        updatedBy: userId,
      },
      include: {
        stage: {
          select: {
            id: true,
            name: true,
            probability: true,
            color: true,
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
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Log the reopen activity
    await this.activitiesService.logDealReopened(
      organizationId,
      userId,
      deal.id,
      deal.name,
      previousStatus,
      targetStage.name,
    );

    return deal;
  }
}
