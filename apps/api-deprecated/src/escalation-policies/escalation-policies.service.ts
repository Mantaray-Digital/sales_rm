import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import type { Prisma } from '@prisma/client';

export interface EscalationThreshold {
  days: number;
  action: 'NOTIFY' | 'BUMP_PRIORITY' | 'REASSIGN' | 'ESCALATE_TO_MANAGER';
  notifyManager: boolean;
  bumpPriority: boolean;
}

export interface CreateEscalationPolicyDto {
  name: string;
  thresholds: EscalationThreshold[];
  isDefault?: boolean;
}

export interface UpdateEscalationPolicyDto {
  name?: string;
  thresholds?: EscalationThreshold[];
  isDefault?: boolean;
}

@Injectable()
export class EscalationPoliciesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: JwtPayload) {
    const { organizationId } = user;

    return this.prisma.escalationPolicy.findMany({
      where: { organizationId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const policy = await this.prisma.escalationPolicy.findFirst({
      where: { id, organizationId },
    });

    if (!policy) {
      throw new NotFoundException('Escalation policy not found');
    }

    return policy;
  }

  async findDefault(user: JwtPayload) {
    const { organizationId } = user;

    return this.prisma.escalationPolicy.findFirst({
      where: { organizationId, isDefault: true },
    });
  }

  async create(dto: CreateEscalationPolicyDto, user: JwtPayload) {
    const { organizationId } = user;

    if (dto.thresholds.length === 0) {
      throw new BadRequestException('At least one threshold is required');
    }

    const sortedThresholds = [...dto.thresholds].sort((a, b) => a.days - b.days);

    if (dto.isDefault) {
      await this.prisma.escalationPolicy.updateMany({
        where: { organizationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return this.prisma.escalationPolicy.create({
      data: {
        organizationId,
        name: dto.name,
        thresholds: sortedThresholds as unknown as Prisma.InputJsonValue,
        isDefault: dto.isDefault ?? false,
      },
    });
  }

  async update(id: string, dto: UpdateEscalationPolicyDto, user: JwtPayload) {
    const { organizationId } = user;

    const existing = await this.prisma.escalationPolicy.findFirst({
      where: { id, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Escalation policy not found');
    }

    if (dto.thresholds && dto.thresholds.length === 0) {
      throw new BadRequestException('At least one threshold is required');
    }

    if (dto.isDefault) {
      await this.prisma.escalationPolicy.updateMany({
        where: { organizationId, isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const updateData: Prisma.EscalationPolicyUpdateInput = {};

    if (dto.name) {
      updateData.name = dto.name;
    }

    if (dto.thresholds) {
      const sortedThresholds = [...dto.thresholds].sort((a, b) => a.days - b.days);
      updateData.thresholds = sortedThresholds as unknown as Prisma.InputJsonValue;
    }

    if (dto.isDefault !== undefined) {
      updateData.isDefault = dto.isDefault;
    }

    return this.prisma.escalationPolicy.update({
      where: { id },
      data: updateData,
    });
  }

  async remove(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const policy = await this.prisma.escalationPolicy.findFirst({
      where: { id, organizationId },
    });

    if (!policy) {
      throw new NotFoundException('Escalation policy not found');
    }

    if (policy.isDefault) {
      throw new BadRequestException('Cannot delete the default escalation policy');
    }

    await this.prisma.escalationPolicy.delete({
      where: { id },
    });

    return { message: 'Escalation policy deleted successfully' };
  }

  async setDefault(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const policy = await this.prisma.escalationPolicy.findFirst({
      where: { id, organizationId },
    });

    if (!policy) {
      throw new NotFoundException('Escalation policy not found');
    }

    await this.prisma.escalationPolicy.updateMany({
      where: { organizationId, isDefault: true },
      data: { isDefault: false },
    });

    return this.prisma.escalationPolicy.update({
      where: { id },
      data: { isDefault: true },
    });
  }

  async clone(id: string, newName: string, user: JwtPayload) {
    const { organizationId } = user;

    const original = await this.prisma.escalationPolicy.findFirst({
      where: { id, organizationId },
    });

    if (!original) {
      throw new NotFoundException('Escalation policy not found');
    }

    return this.prisma.escalationPolicy.create({
      data: {
        organizationId,
        name: newName,
        thresholds: original.thresholds as Prisma.InputJsonValue,
        isDefault: false,
      },
    });
  }
}
