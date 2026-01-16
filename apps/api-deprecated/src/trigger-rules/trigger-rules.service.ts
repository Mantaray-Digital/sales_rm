import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import type { TriggerType, Priority, Prisma } from '@prisma/client';

export interface RuleCondition {
  field: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'greaterThan' | 'lessThan' | 'isEmpty' | 'isNotEmpty';
  value: string | number | boolean;
}

export interface CreateTriggerRuleDto {
  name: string;
  triggerType: TriggerType;
  conditions: RuleCondition[];
  taskTemplateId: string;
  priorityOverride?: Priority;
  dueOffsetMinutes?: number;
  isEnabled?: boolean;
}

export interface UpdateTriggerRuleDto {
  name?: string;
  triggerType?: TriggerType;
  conditions?: RuleCondition[];
  taskTemplateId?: string;
  priorityOverride?: Priority;
  dueOffsetMinutes?: number;
  isEnabled?: boolean;
}

@Injectable()
export class TriggerRulesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: JwtPayload, triggerType?: TriggerType) {
    const { organizationId } = user;

    return this.prisma.triggerRule.findMany({
      where: {
        organizationId,
        ...(triggerType ? { triggerType } : {}),
      },
      include: {
        taskTemplate: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findEnabled(user: JwtPayload, triggerType?: TriggerType) {
    const { organizationId } = user;

    return this.prisma.triggerRule.findMany({
      where: {
        organizationId,
        isEnabled: true,
        ...(triggerType ? { triggerType } : {}),
      },
      include: {
        taskTemplate: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const rule = await this.prisma.triggerRule.findFirst({
      where: { id, organizationId },
      include: {
        taskTemplate: true,
      },
    });

    if (!rule) {
      throw new NotFoundException('Trigger rule not found');
    }

    return rule;
  }

  async create(dto: CreateTriggerRuleDto, user: JwtPayload) {
    const { organizationId, sub: userId } = user;

    const template = await this.prisma.taskTemplate.findFirst({
      where: { id: dto.taskTemplateId, organizationId },
    });

    if (!template) {
      throw new NotFoundException('Task template not found');
    }

    return this.prisma.triggerRule.create({
      data: {
        organizationId,
        createdById: userId,
        name: dto.name,
        triggerType: dto.triggerType,
        conditions: dto.conditions as unknown as Prisma.InputJsonValue,
        taskTemplateId: dto.taskTemplateId,
        priorityOverride: dto.priorityOverride,
        dueOffsetMinutes: dto.dueOffsetMinutes ?? 60,
        isEnabled: dto.isEnabled ?? true,
      },
      include: {
        taskTemplate: true,
      },
    });
  }

  async update(id: string, dto: UpdateTriggerRuleDto, user: JwtPayload) {
    const { organizationId } = user;

    const existing = await this.prisma.triggerRule.findFirst({
      where: { id, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Trigger rule not found');
    }

    if (dto.taskTemplateId) {
      const template = await this.prisma.taskTemplate.findFirst({
        where: { id: dto.taskTemplateId, organizationId },
      });

      if (!template) {
        throw new NotFoundException('Task template not found');
      }
    }

    const updateData: Prisma.TriggerRuleUpdateInput = {
      ...(dto.name && { name: dto.name }),
      ...(dto.triggerType && { triggerType: dto.triggerType }),
      ...(dto.conditions && { conditions: dto.conditions as unknown as Prisma.InputJsonValue }),
      ...(dto.taskTemplateId && { taskTemplate: { connect: { id: dto.taskTemplateId } } }),
      ...(dto.priorityOverride !== undefined && { priorityOverride: dto.priorityOverride }),
      ...(dto.dueOffsetMinutes !== undefined && { dueOffsetMinutes: dto.dueOffsetMinutes }),
      ...(dto.isEnabled !== undefined && { isEnabled: dto.isEnabled }),
    };

    return this.prisma.triggerRule.update({
      where: { id },
      data: updateData,
      include: {
        taskTemplate: true,
      },
    });
  }

  async remove(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const rule = await this.prisma.triggerRule.findFirst({
      where: { id, organizationId },
    });

    if (!rule) {
      throw new NotFoundException('Trigger rule not found');
    }

    await this.prisma.triggerRule.delete({
      where: { id },
    });

    return { message: 'Trigger rule deleted successfully' };
  }

  async toggle(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const rule = await this.prisma.triggerRule.findFirst({
      where: { id, organizationId },
    });

    if (!rule) {
      throw new NotFoundException('Trigger rule not found');
    }

    return this.prisma.triggerRule.update({
      where: { id },
      data: { isEnabled: !rule.isEnabled },
      include: {
        taskTemplate: true,
      },
    });
  }

  async clone(id: string, newName: string, user: JwtPayload) {
    const { organizationId, sub: userId } = user;

    const original = await this.prisma.triggerRule.findFirst({
      where: { id, organizationId },
    });

    if (!original) {
      throw new NotFoundException('Trigger rule not found');
    }

    return this.prisma.triggerRule.create({
      data: {
        organizationId,
        createdById: userId,
        name: newName,
        triggerType: original.triggerType,
        conditions: original.conditions as Prisma.InputJsonValue,
        taskTemplateId: original.taskTemplateId,
        priorityOverride: original.priorityOverride,
        dueOffsetMinutes: original.dueOffsetMinutes,
        isEnabled: false,
      },
      include: {
        taskTemplate: true,
      },
    });
  }
}
