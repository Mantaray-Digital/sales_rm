import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions';
import { ApprovalRulesService } from '../approval-rules/approval-rules.service';
import { PendingApprovalsService } from '../pending-approvals/pending-approvals.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { QueryAccountDto } from './dto/query-account.dto';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { PaginatedResponse } from '../common/dto/pagination-response.interface';

@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permissions: PermissionsService,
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
   * Find all accounts with pagination and filtering
   */
  async findAll(
    user: JwtPayload,
    query: QueryAccountDto,
  ): Promise<PaginatedResponse<any>> {
    const { organizationId, role, sub: userId } = user;
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      industry,
      tagId,
      ownerId,
      minHealthScore,
      maxHealthScore,
    } = query;

    const where = await this.buildWhereClause(organizationId, role, userId);

    // Apply filters
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { website: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (industry) {
      where.industry = industry;
    }

    if (tagId) {
      where.tags = {
        some: {
          tagId,
        },
      };
    }

    if (ownerId) {
      where.ownerId = ownerId;
    }

    if (minHealthScore !== undefined || maxHealthScore !== undefined) {
      where.healthScore = {};
      if (minHealthScore !== undefined) {
        where.healthScore.gte = minHealthScore;
      }
      if (maxHealthScore !== undefined) {
        where.healthScore.lte = maxHealthScore;
      }
    }

    // Execute query with pagination
    const [data, total] = await Promise.all([
      this.prisma.account.findMany({
        where,
        include: {
          tags: {
            include: {
              tag: {
                select: {
                  id: true,
                  name: true,
                  color: true,
                },
              },
            },
          },
          owner: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
          contacts: {
            select: {
              id: true,
              name: true,
              email: true,
              isPrimary: true,
            },
            take: 5,
          },
          _count: {
            select: {
              contacts: true,
              deals: true,
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.account.count({ where }),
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
   * Find one account by ID
   */
  async findOne(id: string, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    const account = await this.prisma.account.findFirst({
      where: {
        ...where,
        id,
      },
      include: {
        tags: {
          include: {
            tag: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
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
        contacts: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            title: true,
            isPrimary: true,
            status: true,
          },
        },
        deals: {
          select: {
            id: true,
            name: true,
            value: true,
            stage: {
              select: {
                id: true,
                name: true,
              },
            },
            status: true,
          },
        },
        activities: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 10,
        },
        tasks: {
          where: {
            status: {
              not: 'COMPLETED',
            },
          },
          orderBy: {
            dueDate: 'asc',
          },
          take: 5,
        },
        _count: {
          select: {
            contacts: true,
            deals: true,
            activities: true,
          },
        },
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    return account;
  }

  /**
   * Create a new account
   */
  async create(createAccountDto: CreateAccountDto, user: JwtPayload) {
    const { organizationId, sub: userId } = user;
    const { tagIds, ...accountData } = createAccountDto;

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'ACCOUNT',
      'CREATE',
      createAccountDto,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'ACCOUNT',
        actionType: 'CREATE',
        payload: createAccountDto,
        user,
      });
    }

    const account = await this.prisma.account.create({
      data: {
        ...accountData,
        organizationId,
        ownerId: userId,
        createdBy: userId,
        updatedBy: userId,
        ...(tagIds && tagIds.length > 0
          ? {
              tags: {
                create: tagIds.map((tagId: string) => ({
                  tagId,
                })),
              },
            }
          : {}),
      },
      include: {
        tags: {
          include: {
            tag: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            contacts: true,
            deals: true,
          },
        },
      },
    });

    return account;
  }

  /**
   * Update an account
   */
  async update(
    id: string,
    updateAccountDto: UpdateAccountDto,
    user: JwtPayload,
  ) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if account exists and user has access
    const existingAccount = await this.prisma.account.findFirst({
      where: {
        ...where,
        id,
      },
    });

    if (!existingAccount) {
      throw new NotFoundException('Account not found');
    }

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'ACCOUNT',
      'UPDATE',
      updateAccountDto,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'ACCOUNT',
        entityId: id,
        actionType: 'UPDATE',
        payload: updateAccountDto,
        previousData: existingAccount as unknown as Record<string, any>,
        user,
      });
    }

    const { tagIds, ...accountData } = updateAccountDto as any;

    // Update health score timestamp if health score is being updated
    const updateData: any = { ...accountData };
    if (accountData.healthScore !== undefined) {
      updateData.healthScoreUpdatedAt = new Date();
    }

    // Update account
    const account = await this.prisma.account.update({
      where: { id },
      data: {
        ...updateData,
        updatedBy: userId,
        ...(tagIds
          ? {
              tags: {
                deleteMany: {},
                create: tagIds.map((tagId: string) => ({
                  tagId,
                })),
              },
            }
          : {}),
      },
      include: {
        tags: {
          include: {
            tag: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            contacts: true,
            deals: true,
          },
        },
      },
    });

    return account;
  }

  /**
   * Soft delete an account
   */
  async remove(id: string, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if account exists and user has access
    const existingAccount = await this.prisma.account.findFirst({
      where: {
        ...where,
        id,
      },
    });

    if (!existingAccount) {
      throw new NotFoundException('Account not found');
    }

    // Check delete permission
    await this.permissions.requirePermission(
      userId,
      'accounts.delete',
      existingAccount.ownerId,
    );

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'ACCOUNT',
      'DELETE',
      existingAccount,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'ACCOUNT',
        entityId: id,
        actionType: 'DELETE',
        payload: {},
        previousData: existingAccount as unknown as Record<string, any>,
        user,
      });
    }

    await this.prisma.account.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedBy: userId,
      },
    });

    return { message: 'Account deleted successfully' };
  }

  /**
   * Bulk delete accounts
   */
  async bulkDelete(ids: string[], user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;

    // Check bulk delete permission
    await this.permissions.requirePermission(userId, 'bulk.delete');

    const where = await this.buildWhereClause(organizationId, role, userId);

    const result = await this.prisma.account.updateMany({
      where: {
        ...where,
        id: {
          in: ids,
        },
      },
      data: {
        deletedAt: new Date(),
        updatedBy: userId,
      },
    });

    return { deleted: result.count };
  }

  /**
   * Bulk update tags
   */
  async bulkUpdateTags(ids: string[], tagIds: string[], user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Verify accounts exist and user has access
    const accounts = await this.prisma.account.findMany({
      where: {
        ...where,
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
      },
    });

    if (accounts.length === 0) {
      throw new NotFoundException('No accounts found');
    }

    // Delete existing tags and create new ones
    await this.prisma.$transaction([
      this.prisma.accountTag.deleteMany({
        where: {
          accountId: {
            in: ids,
          },
        },
      }),
      this.prisma.accountTag.createMany({
        data: accounts.flatMap((account) =>
          tagIds.map((tagId: string) => ({
            accountId: account.id,
            tagId,
          })),
        ),
      }),
    ]);

    return { updated: accounts.length };
  }

  /**
   * Bulk update owner
   */
  async bulkUpdateOwner(ids: string[], ownerId: string, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;

    // Check bulk reassign permission
    await this.permissions.requirePermission(userId, 'bulk.reassign');

    const where = await this.buildWhereClause(organizationId, role, userId);

    const result = await this.prisma.account.updateMany({
      where: {
        ...where,
        id: {
          in: ids,
        },
      },
      data: {
        ownerId,
        updatedBy: userId,
      },
    });

    return { updated: result.count };
  }
}
