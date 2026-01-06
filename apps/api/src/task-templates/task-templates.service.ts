import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import type { Priority } from '@prisma/client';

export interface CreateTaskTemplateDto {
  title: string;
  description?: string;
  defaultPriority?: Priority;
  defaultDuration?: number;
}

export interface UpdateTaskTemplateDto {
  title?: string;
  description?: string;
  defaultPriority?: Priority;
  defaultDuration?: number;
}

@Injectable()
export class TaskTemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: JwtPayload) {
    const { organizationId } = user;

    return this.prisma.taskTemplate.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const template = await this.prisma.taskTemplate.findFirst({
      where: { id, organizationId },
    });

    if (!template) {
      throw new NotFoundException('Task template not found');
    }

    return template;
  }

  async create(dto: CreateTaskTemplateDto, user: JwtPayload) {
    const { organizationId, sub: userId } = user;

    return this.prisma.taskTemplate.create({
      data: {
        organizationId,
        createdById: userId,
        title: dto.title,
        description: dto.description,
        defaultPriority: dto.defaultPriority || 'MEDIUM',
        defaultDuration: dto.defaultDuration,
      },
    });
  }

  async update(id: string, dto: UpdateTaskTemplateDto, user: JwtPayload) {
    const { organizationId } = user;

    const existing = await this.prisma.taskTemplate.findFirst({
      where: { id, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Task template not found');
    }

    return this.prisma.taskTemplate.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const template = await this.prisma.taskTemplate.findFirst({
      where: { id, organizationId },
      include: {
        _count: {
          select: {
            playbookSteps: true,
            triggerRules: true,
          },
        },
      },
    });

    if (!template) {
      throw new NotFoundException('Task template not found');
    }

    await this.prisma.taskTemplate.delete({
      where: { id },
    });

    return { message: 'Task template deleted successfully' };
  }
}
