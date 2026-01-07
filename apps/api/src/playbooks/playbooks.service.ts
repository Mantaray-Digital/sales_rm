import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

export interface CreatePlaybookDto {
  name: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdatePlaybookDto {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface AddStageConfigDto {
  dealStageId: string;
  order: number;
}

export interface AddStepDto {
  taskTemplateId: string;
  order: number;
  dueOffsetMinutes: number;
  relativeTo?: 'STAGE_ENTRY' | 'PREVIOUS_STEP';
}

export interface UpdateStepDto {
  order?: number;
  dueOffsetMinutes?: number;
  relativeTo?: 'STAGE_ENTRY' | 'PREVIOUS_STEP';
}

@Injectable()
export class PlaybooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: JwtPayload, includeInactive = false) {
    const { organizationId } = user;

    return this.prisma.playbook.findMany({
      where: {
        organizationId,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        stageConfigs: {
          include: {
            dealStage: true,
            steps: {
              include: {
                taskTemplate: true,
              },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const playbook = await this.prisma.playbook.findFirst({
      where: { id, organizationId },
      include: {
        stageConfigs: {
          include: {
            dealStage: true,
            steps: {
              include: {
                taskTemplate: true,
              },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!playbook) {
      throw new NotFoundException('Playbook not found');
    }

    return playbook;
  }

  async create(dto: CreatePlaybookDto, user: JwtPayload) {
    const { organizationId, sub: userId } = user;

    return this.prisma.playbook.create({
      data: {
        organizationId,
        createdById: userId,
        name: dto.name,
        description: dto.description,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: string, dto: UpdatePlaybookDto, user: JwtPayload) {
    const { organizationId } = user;

    const existing = await this.prisma.playbook.findFirst({
      where: { id, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Playbook not found');
    }

    return this.prisma.playbook.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const playbook = await this.prisma.playbook.findFirst({
      where: { id, organizationId },
    });

    if (!playbook) {
      throw new NotFoundException('Playbook not found');
    }

    await this.prisma.playbook.delete({
      where: { id },
    });

    return { message: 'Playbook deleted successfully' };
  }

  async clone(id: string, newName: string, user: JwtPayload) {
    const { organizationId, sub: userId } = user;

    const original = await this.prisma.playbook.findFirst({
      where: { id, organizationId },
      include: {
        stageConfigs: {
          include: {
            steps: true,
          },
        },
      },
    });

    if (!original) {
      throw new NotFoundException('Playbook not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const newPlaybook = await tx.playbook.create({
        data: {
          organizationId,
          createdById: userId,
          name: newName,
          description: original.description,
          isActive: false,
        },
      });

      for (const config of original.stageConfigs) {
        const newConfig = await tx.playbookStageConfig.create({
          data: {
            playbookId: newPlaybook.id,
            dealStageId: config.dealStageId,
            order: config.order,
          },
        });

        for (const step of config.steps) {
          await tx.playbookStep.create({
            data: {
              stageConfigId: newConfig.id,
              taskTemplateId: step.taskTemplateId,
              order: step.order,
              dueOffsetMinutes: step.dueOffsetMinutes,
              relativeTo: step.relativeTo,
            },
          });
        }
      }

      return this.findOne(newPlaybook.id, user);
    });
  }

  // Stage Config operations
  async addStageConfig(playbookId: string, dto: AddStageConfigDto, user: JwtPayload) {
    const { organizationId } = user;

    const playbook = await this.prisma.playbook.findFirst({
      where: { id: playbookId, organizationId },
    });

    if (!playbook) {
      throw new NotFoundException('Playbook not found');
    }

    const dealStage = await this.prisma.dealStage.findFirst({
      where: { id: dto.dealStageId, organizationId },
    });

    if (!dealStage) {
      throw new NotFoundException('Deal stage not found');
    }

    const existingConfig = await this.prisma.playbookStageConfig.findFirst({
      where: { playbookId, dealStageId: dto.dealStageId },
    });

    if (existingConfig) {
      throw new BadRequestException('Stage already configured for this playbook');
    }

    return this.prisma.playbookStageConfig.create({
      data: {
        playbookId,
        dealStageId: dto.dealStageId,
        order: dto.order,
      },
      include: {
        dealStage: true,
        steps: {
          include: { taskTemplate: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  }

  async removeStageConfig(configId: string, user: JwtPayload) {
    const { organizationId } = user;

    const config = await this.prisma.playbookStageConfig.findFirst({
      where: { id: configId },
      include: { playbook: true },
    });

    if (!config || config.playbook.organizationId !== organizationId) {
      throw new NotFoundException('Stage config not found');
    }

    await this.prisma.playbookStageConfig.delete({
      where: { id: configId },
    });

    return { message: 'Stage config removed successfully' };
  }

  // Step operations
  async addStep(stageConfigId: string, dto: AddStepDto, user: JwtPayload) {
    const { organizationId } = user;

    const config = await this.prisma.playbookStageConfig.findFirst({
      where: { id: stageConfigId },
      include: { playbook: true },
    });

    if (!config || config.playbook.organizationId !== organizationId) {
      throw new NotFoundException('Stage config not found');
    }

    const template = await this.prisma.taskTemplate.findFirst({
      where: { id: dto.taskTemplateId, organizationId },
    });

    if (!template) {
      throw new NotFoundException('Task template not found');
    }

    return this.prisma.playbookStep.create({
      data: {
        stageConfigId,
        taskTemplateId: dto.taskTemplateId,
        order: dto.order,
        dueOffsetMinutes: dto.dueOffsetMinutes,
        relativeTo: dto.relativeTo || 'STAGE_ENTRY',
      },
      include: { taskTemplate: true },
    });
  }

  async updateStep(stepId: string, dto: UpdateStepDto, user: JwtPayload) {
    const { organizationId } = user;

    const step = await this.prisma.playbookStep.findFirst({
      where: { id: stepId },
      include: {
        stageConfig: {
          include: { playbook: true },
        },
      },
    });

    if (!step || step.stageConfig.playbook.organizationId !== organizationId) {
      throw new NotFoundException('Step not found');
    }

    return this.prisma.playbookStep.update({
      where: { id: stepId },
      data: dto,
      include: { taskTemplate: true },
    });
  }

  async removeStep(stepId: string, user: JwtPayload) {
    const { organizationId } = user;

    const step = await this.prisma.playbookStep.findFirst({
      where: { id: stepId },
      include: {
        stageConfig: {
          include: { playbook: true },
        },
      },
    });

    if (!step || step.stageConfig.playbook.organizationId !== organizationId) {
      throw new NotFoundException('Step not found');
    }

    await this.prisma.playbookStep.delete({
      where: { id: stepId },
    });

    return { message: 'Step removed successfully' };
  }

  async reorderSteps(
    stageConfigId: string,
    stepOrders: { id: string; order: number }[],
    user: JwtPayload,
  ) {
    const { organizationId } = user;

    const config = await this.prisma.playbookStageConfig.findFirst({
      where: { id: stageConfigId },
      include: { playbook: true },
    });

    if (!config || config.playbook.organizationId !== organizationId) {
      throw new NotFoundException('Stage config not found');
    }

    await this.prisma.$transaction(
      stepOrders.map(({ id, order }) =>
        this.prisma.playbookStep.update({
          where: { id },
          data: { order },
        }),
      ),
    );

    return this.prisma.playbookStep.findMany({
      where: { stageConfigId },
      include: { taskTemplate: true },
      orderBy: { order: 'asc' },
    });
  }
}
