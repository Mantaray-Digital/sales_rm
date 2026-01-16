import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions';
import { ApprovalRulesService } from '../approval-rules/approval-rules.service';
import { PendingApprovalsService } from '../pending-approvals/pending-approvals.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { QueryContactDto } from './dto/query-contact.dto';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { PaginatedResponse } from '../common/dto/pagination-response.interface';

@Injectable()
export class ContactsService {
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
   * Find all contacts with pagination and filtering
   */
  async findAll(
    user: JwtPayload,
    query: QueryContactDto,
  ): Promise<PaginatedResponse<any>> {
    const { organizationId, role, sub: userId } = user;

    // Check permission
    await this.permissions.requirePermission(userId, 'contacts.read');

    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      status,
      accountId,
      leadSourceId,
      tagId,
      ownerId,
    } = query;

    const where = await this.buildWhereClause(organizationId, role, userId);

    // Apply filters
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (accountId) {
      where.accountId = accountId;
    }

    if (leadSourceId) {
      where.leadSourceId = leadSourceId;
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

    // Execute query with pagination
    const [data, total] = await Promise.all([
      this.prisma.contact.findMany({
        where,
        include: {
          account: {
            select: {
              id: true,
              name: true,
            },
          },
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
          leadSource: {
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
      this.prisma.contact.count({ where }),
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
   * Find one contact by ID
   */
  async findOne(id: string, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;

    // Check permission
    await this.permissions.requirePermission(userId, 'contacts.read');

    const where = await this.buildWhereClause(organizationId, role, userId);

    const contact = await this.prisma.contact.findFirst({
      where: {
        ...where,
        id,
      },
      include: {
        account: {
          select: {
            id: true,
            name: true,
          },
        },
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
        leadSource: {
          select: {
            id: true,
            name: true,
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
      },
    });

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  /**
   * Create a new contact
   */
  async create(createContactDto: CreateContactDto, user: JwtPayload) {
    const { organizationId, sub: userId } = user;
    const { tagIds, ...contactData } = createContactDto;

    // Check permission
    await this.permissions.requirePermission(userId, 'contacts.create');

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'CONTACT',
      'CREATE',
      createContactDto,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'CONTACT',
        actionType: 'CREATE',
        payload: createContactDto,
        user,
      });
    }

    const contact = await this.prisma.contact.create({
      data: {
        ...contactData,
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
        account: {
          select: {
            id: true,
            name: true,
          },
        },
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
      },
    });

    return contact;
  }

  /**
   * Update a contact
   */
  async update(
    id: string,
    updateContactDto: UpdateContactDto,
    user: JwtPayload,
  ) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if contact exists and user has access
    const existingContact = await this.prisma.contact.findFirst({
      where: {
        ...where,
        id,
      },
    });

    if (!existingContact) {
      throw new NotFoundException('Contact not found');
    }

    // Check permission with resource owner for scope validation
    await this.permissions.requirePermission(userId, 'contacts.update', existingContact.ownerId);

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'CONTACT',
      'UPDATE',
      updateContactDto,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'CONTACT',
        entityId: id,
        actionType: 'UPDATE',
        payload: updateContactDto,
        previousData: existingContact as unknown as Record<string, any>,
        user,
      });
    }

    const { tagIds, ...contactData } = updateContactDto as any;

    // Update contact
    const contact = await this.prisma.contact.update({
      where: { id },
      data: {
        ...contactData,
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
        account: {
          select: {
            id: true,
            name: true,
          },
        },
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
      },
    });

    return contact;
  }

  /**
   * Soft delete a contact
   */
  async remove(id: string, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;
    const where = await this.buildWhereClause(organizationId, role, userId);

    // Check if contact exists and user has access
    const existingContact = await this.prisma.contact.findFirst({
      where: {
        ...where,
        id,
      },
    });

    if (!existingContact) {
      throw new NotFoundException('Contact not found');
    }

    // Check delete permission
    await this.permissions.requirePermission(
      userId,
      'contacts.delete',
      existingContact.ownerId,
    );

    // Check if approval is required
    const approvalRule = await this.approvalRulesService.checkApprovalRequired(
      'CONTACT',
      'DELETE',
      existingContact,
      user,
    );

    if (approvalRule) {
      return this.pendingApprovalsService.create({
        approvalRule,
        entityType: 'CONTACT',
        entityId: id,
        actionType: 'DELETE',
        payload: {},
        previousData: existingContact as unknown as Record<string, any>,
        user,
      });
    }

    await this.prisma.contact.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedBy: userId,
      },
    });

    return { message: 'Contact deleted successfully' };
  }

  /**
   * Bulk delete contacts
   */
  async bulkDelete(ids: string[], user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;

    // Check bulk delete permission
    await this.permissions.requirePermission(userId, 'bulk.delete');

    const where = await this.buildWhereClause(organizationId, role, userId);

    const result = await this.prisma.contact.updateMany({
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

    // Verify contacts exist and user has access
    const contacts = await this.prisma.contact.findMany({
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

    if (contacts.length === 0) {
      throw new NotFoundException('No contacts found');
    }

    // Delete existing tags and create new ones
    await this.prisma.$transaction([
      this.prisma.contactTag.deleteMany({
        where: {
          contactId: {
            in: ids,
          },
        },
      }),
      this.prisma.contactTag.createMany({
        data: contacts.flatMap((contact) =>
          tagIds.map((tagId: string) => ({
            contactId: contact.id,
            tagId,
          })),
        ),
      }),
    ]);

    return { updated: contacts.length };
  }

  /**
   * Bulk update owner
   */
  async bulkUpdateOwner(ids: string[], ownerId: string, user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;

    // Check bulk reassign permission
    await this.permissions.requirePermission(userId, 'bulk.reassign');

    const where = await this.buildWhereClause(organizationId, role, userId);

    const result = await this.prisma.contact.updateMany({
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
