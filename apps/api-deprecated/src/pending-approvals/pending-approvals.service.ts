import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import type {
  ApprovalEntity,
  ApprovalAction,
  ApprovalRule,
  ApprovalStatus,
} from '@prisma/client';

export interface CreatePendingApprovalParams {
  approvalRule: ApprovalRule;
  entityType: ApprovalEntity;
  entityId?: string;
  actionType: ApprovalAction;
  payload: Record<string, any>;
  previousData?: Record<string, any>;
  user: JwtPayload;
}

@Injectable()
export class PendingApprovalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAll(user: JwtPayload, status?: ApprovalStatus) {
    const { organizationId, role, sub: userId } = user;

    // Build where clause based on role
    const where: any = {
      organizationId,
      ...(status && { status }),
    };

    if (role === 'REP') {
      // REP sees only their own requests
      where.requesterId = userId;
    } else if (role === 'MANAGER') {
      // MANAGER sees their own + team member requests
      const managedTeams = await this.prisma.team.findMany({
        where: { managerId: userId, organizationId },
        include: { members: { select: { id: true } } },
      });
      const teamMemberIds = managedTeams.flatMap((t) => t.members.map((m) => m.id));

      where.OR = [
        { requesterId: userId },
        { requesterId: { in: teamMemberIds } },
      ];
    }
    // ADMIN sees all

    return this.prisma.pendingApproval.findMany({
      where,
      include: {
        approvalRule: { select: { id: true, name: true } },
        requester: { select: { id: true, name: true, avatarUrl: true } },
        approver: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: JwtPayload) {
    const approval = await this.prisma.pendingApproval.findFirst({
      where: {
        id,
        organizationId: user.organizationId,
      },
      include: {
        approvalRule: true,
        requester: { select: { id: true, name: true, email: true, avatarUrl: true } },
        approver: { select: { id: true, name: true, email: true, avatarUrl: true } },
      },
    });

    if (!approval) {
      throw new NotFoundException('Pending approval not found');
    }

    // Check access
    await this.checkAccess(approval, user);

    return approval;
  }

  async create(params: CreatePendingApprovalParams) {
    const { approvalRule, entityType, entityId, actionType, payload, previousData, user } = params;

    const pendingApproval = await this.prisma.pendingApproval.create({
      data: {
        organizationId: user.organizationId,
        approvalRuleId: approvalRule.id,
        requesterId: user.sub,
        entityType,
        entityId,
        actionType,
        payload,
        previousData,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
      include: {
        requester: { select: { id: true, name: true } },
      },
    });

    // Notify team manager(s)
    await this.notifyManagers(pendingApproval, user);

    return {
      pendingApproval: true,
      pendingApprovalId: pendingApproval.id,
      message: `This action requires manager approval: ${approvalRule.name}`,
    };
  }

  async approve(id: string, user: JwtPayload, note?: string) {
    const approval = await this.findOne(id, user);

    if (approval.status !== 'PENDING') {
      throw new BadRequestException('This approval request has already been processed');
    }

    // Only ADMIN/MANAGER can approve
    if (user.role === 'REP') {
      throw new ForbiddenException('Only managers can approve requests');
    }

    // MANAGER can only approve team member requests
    if (user.role === 'MANAGER') {
      const hasAccess = await this.canManagerApprove(user, approval.requesterId);
      if (!hasAccess) {
        throw new ForbiddenException('You can only approve requests from your team members');
      }
    }

    // Execute the approved action
    const result = await this.executeApprovedAction(approval);

    // Update approval status
    await this.prisma.pendingApproval.update({
      where: { id },
      data: {
        status: 'APPROVED',
        approverId: user.sub,
        reviewedAt: new Date(),
        reviewNote: note,
      },
    });

    // Notify requester
    await this.notificationsService.create({
      userId: approval.requesterId,
      type: 'APPROVAL_GRANTED',
      title: 'Request Approved',
      message: `Your ${approval.entityType.toLowerCase()} ${approval.actionType.toLowerCase()} request was approved`,
      actionUrl: this.getEntityUrl(approval.entityType, result?.id || approval.entityId),
    });

    return { success: true, result };
  }

  async reject(id: string, user: JwtPayload, note: string) {
    if (!note) {
      throw new BadRequestException('Rejection reason is required');
    }

    const approval = await this.findOne(id, user);

    if (approval.status !== 'PENDING') {
      throw new BadRequestException('This approval request has already been processed');
    }

    // Only ADMIN/MANAGER can reject
    if (user.role === 'REP') {
      throw new ForbiddenException('Only managers can reject requests');
    }

    // MANAGER can only reject team member requests
    if (user.role === 'MANAGER') {
      const hasAccess = await this.canManagerApprove(user, approval.requesterId);
      if (!hasAccess) {
        throw new ForbiddenException('You can only reject requests from your team members');
      }
    }

    // Update approval status
    await this.prisma.pendingApproval.update({
      where: { id },
      data: {
        status: 'REJECTED',
        approverId: user.sub,
        reviewedAt: new Date(),
        reviewNote: note,
      },
    });

    // Notify requester
    await this.notificationsService.create({
      userId: approval.requesterId,
      type: 'APPROVAL_REJECTED',
      title: 'Request Rejected',
      message: `Your ${approval.entityType.toLowerCase()} request was rejected: ${note}`,
      actionUrl: `/pending-approvals/${id}`,
    });

    return { success: true };
  }

  async cancel(id: string, user: JwtPayload) {
    const approval = await this.findOne(id, user);

    // Only requester can cancel
    if (approval.requesterId !== user.sub) {
      throw new ForbiddenException('Only the requester can cancel this request');
    }

    if (approval.status !== 'PENDING') {
      throw new BadRequestException('This approval request has already been processed');
    }

    await this.prisma.pendingApproval.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    return { success: true };
  }

  async getPendingCount(user: JwtPayload): Promise<number> {
    const { organizationId, role, sub: userId } = user;

    // Only ADMIN/MANAGER see pending approvals to review
    if (role === 'REP') {
      return 0;
    }

    const where: any = {
      organizationId,
      status: 'PENDING',
    };

    if (role === 'MANAGER') {
      const managedTeams = await this.prisma.team.findMany({
        where: { managerId: userId, organizationId },
        include: { members: { select: { id: true } } },
      });
      const teamMemberIds = managedTeams.flatMap((t) => t.members.map((m) => m.id));

      where.requesterId = { in: teamMemberIds };
    }

    return this.prisma.pendingApproval.count({ where });
  }

  private async checkAccess(approval: any, user: JwtPayload) {
    const { role, sub: userId } = user;

    // Requester can always see their own
    if (approval.requesterId === userId) {
      return;
    }

    // ADMIN can see all
    if (role === 'ADMIN') {
      return;
    }

    // MANAGER can see team member requests
    if (role === 'MANAGER') {
      const hasAccess = await this.canManagerApprove(user, approval.requesterId);
      if (hasAccess) {
        return;
      }
    }

    throw new ForbiddenException('Access denied');
  }

  private async canManagerApprove(manager: JwtPayload, requesterId: string): Promise<boolean> {
    const managedTeams = await this.prisma.team.findMany({
      where: { managerId: manager.sub, organizationId: manager.organizationId },
      include: { members: { select: { id: true } } },
    });
    const teamMemberIds = managedTeams.flatMap((t) => t.members.map((m) => m.id));
    return teamMemberIds.includes(requesterId);
  }

  private async executeApprovedAction(approval: any): Promise<any> {
    const payload = approval.payload as Record<string, any>;

    switch (approval.entityType) {
      case 'DEAL':
        return this.executeDealAction(approval.actionType, approval.entityId, payload, approval.organizationId, approval.requesterId);
      case 'CONTACT':
        return this.executeContactAction(approval.actionType, approval.entityId, payload, approval.organizationId, approval.requesterId);
      case 'ACCOUNT':
        return this.executeAccountAction(approval.actionType, approval.entityId, payload, approval.organizationId, approval.requesterId);
      case 'ACTIVITY':
        return this.executeActivityAction(approval.actionType, approval.entityId, payload, approval.organizationId, approval.requesterId);
      default:
        throw new BadRequestException(`Unknown entity type: ${approval.entityType}`);
    }
  }

  private async executeDealAction(
    action: ApprovalAction,
    entityId: string | null,
    payload: Record<string, any>,
    organizationId: string,
    userId: string,
  ) {
    switch (action) {
      case 'CREATE':
        return this.prisma.deal.create({
          data: {
            ...payload,
            organizationId,
            ownerId: userId,
            createdBy: userId,
            updatedBy: userId,
          } as any,
        });
      case 'UPDATE':
        if (!entityId) throw new BadRequestException('Entity ID required for update');
        return this.prisma.deal.update({
          where: { id: entityId },
          data: { ...payload, updatedBy: userId },
        });
      case 'DELETE':
        if (!entityId) throw new BadRequestException('Entity ID required for delete');
        return this.prisma.deal.update({
          where: { id: entityId },
          data: { deletedAt: new Date() },
        });
      default:
        throw new BadRequestException(`Unknown action: ${action}`);
    }
  }

  private async executeContactAction(
    action: ApprovalAction,
    entityId: string | null,
    payload: Record<string, any>,
    organizationId: string,
    userId: string,
  ) {
    switch (action) {
      case 'CREATE':
        return this.prisma.contact.create({
          data: {
            ...payload,
            organizationId,
            ownerId: userId,
            createdBy: userId,
            updatedBy: userId,
          } as any,
        });
      case 'UPDATE':
        if (!entityId) throw new BadRequestException('Entity ID required for update');
        return this.prisma.contact.update({
          where: { id: entityId },
          data: { ...payload, updatedBy: userId },
        });
      case 'DELETE':
        if (!entityId) throw new BadRequestException('Entity ID required for delete');
        return this.prisma.contact.update({
          where: { id: entityId },
          data: { deletedAt: new Date() },
        });
      default:
        throw new BadRequestException(`Unknown action: ${action}`);
    }
  }

  private async executeAccountAction(
    action: ApprovalAction,
    entityId: string | null,
    payload: Record<string, any>,
    organizationId: string,
    userId: string,
  ) {
    switch (action) {
      case 'CREATE':
        return this.prisma.account.create({
          data: {
            ...payload,
            organizationId,
            ownerId: userId,
            createdBy: userId,
            updatedBy: userId,
          } as any,
        });
      case 'UPDATE':
        if (!entityId) throw new BadRequestException('Entity ID required for update');
        return this.prisma.account.update({
          where: { id: entityId },
          data: { ...payload, updatedBy: userId },
        });
      case 'DELETE':
        if (!entityId) throw new BadRequestException('Entity ID required for delete');
        return this.prisma.account.update({
          where: { id: entityId },
          data: { deletedAt: new Date() },
        });
      default:
        throw new BadRequestException(`Unknown action: ${action}`);
    }
  }

  private async executeActivityAction(
    action: ApprovalAction,
    entityId: string | null,
    payload: Record<string, any>,
    organizationId: string,
    userId: string,
  ) {
    switch (action) {
      case 'CREATE':
        return this.prisma.activity.create({
          data: { ...payload, organizationId, userId } as any,
        });
      case 'UPDATE':
        if (!entityId) throw new BadRequestException('Entity ID required for update');
        return this.prisma.activity.update({
          where: { id: entityId },
          data: payload,
        });
      case 'DELETE':
        if (!entityId) throw new BadRequestException('Entity ID required for delete');
        return this.prisma.activity.update({
          where: { id: entityId },
          data: { deletedAt: new Date() },
        });
      default:
        throw new BadRequestException(`Unknown action: ${action}`);
    }
  }

  private async notifyManagers(approval: any, user: JwtPayload) {
    // Find the team manager for the requester
    const team = await this.prisma.team.findFirst({
      where: {
        members: { some: { id: user.sub } },
        organizationId: user.organizationId,
      },
      select: { managerId: true },
    });

    if (team?.managerId) {
      await this.notificationsService.create({
        userId: team.managerId,
        type: 'APPROVAL_REQUESTED',
        title: 'Approval Required',
        message: `${approval.requester.name} requested approval for ${approval.entityType.toLowerCase()} ${approval.actionType.toLowerCase()}`,
        actionUrl: `/pending-approvals/${approval.id}`,
      });
    }

    // Also notify all org admins
    const admins = await this.prisma.user.findMany({
      where: {
        organizationId: user.organizationId,
        role: 'ADMIN',
        deletedAt: null,
        id: { not: user.sub }, // Don't notify self
      },
      select: { id: true },
    });

    for (const admin of admins) {
      await this.notificationsService.create({
        userId: admin.id,
        type: 'APPROVAL_REQUESTED',
        title: 'Approval Required',
        message: `${approval.requester.name} requested approval for ${approval.entityType.toLowerCase()} ${approval.actionType.toLowerCase()}`,
        actionUrl: `/pending-approvals/${approval.id}`,
      });
    }
  }

  private getEntityUrl(entityType: ApprovalEntity, entityId?: string | null): string {
    if (!entityId) return '/dashboard';

    switch (entityType) {
      case 'DEAL':
        return `/pipeline?deal=${entityId}`;
      case 'CONTACT':
        return `/contacts?contact=${entityId}`;
      case 'ACCOUNT':
        return `/accounts?account=${entityId}`;
      case 'ACTIVITY':
        return `/activities`;
      default:
        return '/dashboard';
    }
  }
}
