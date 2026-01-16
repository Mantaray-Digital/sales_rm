import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Injectable()
export class DealStagesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find all deal stages for the organization
   */
  async findAll(user: JwtPayload) {
    const { organizationId } = user;

    const stages = await this.prisma.dealStage.findMany({
      where: { organizationId },
      orderBy: { order: 'asc' },
    });

    return stages;
  }

  /**
   * Find one stage by ID
   */
  async findOne(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const stage = await this.prisma.dealStage.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!stage) {
      throw new NotFoundException('Deal stage not found');
    }

    return stage;
  }

  /**
   * Create a new deal stage
   */
  async create(
    data: {
      name: string;
      probability: number;
      color?: string;
    },
    user: JwtPayload,
  ) {
    const { organizationId } = user;

    // Get the highest order number
    const maxOrder = await this.prisma.dealStage.aggregate({
      where: { organizationId },
      _max: { order: true },
    });

    const stage = await this.prisma.dealStage.create({
      data: {
        organizationId,
        name: data.name,
        probability: data.probability,
        color: data.color || '#3b82f6',
        order: (maxOrder._max.order ?? 0) + 1,
      },
    });

    return stage;
  }

  /**
   * Update a deal stage
   */
  async update(
    id: string,
    data: {
      name?: string;
      probability?: number;
      color?: string;
      order?: number;
    },
    user: JwtPayload,
  ) {
    const { organizationId } = user;

    const existingStage = await this.prisma.dealStage.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!existingStage) {
      throw new NotFoundException('Deal stage not found');
    }

    const stage = await this.prisma.dealStage.update({
      where: { id },
      data,
    });

    return stage;
  }

  /**
   * Delete a deal stage, moving deals to default stage
   */
  async remove(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const stage = await this.prisma.dealStage.findFirst({
      where: {
        id,
        organizationId,
      },
      include: {
        _count: {
          select: { deals: true },
        },
      },
    });

    if (!stage) {
      throw new NotFoundException('Deal stage not found');
    }

    // Cannot delete the default stage
    if (stage.isDefault) {
      throw new BadRequestException(
        'Cannot delete the default stage. Set another stage as default first.',
      );
    }

    // If there are deals in this stage, move them to the default stage
    if (stage._count.deals > 0) {
      // Find the default stage
      let defaultStage = await this.prisma.dealStage.findFirst({
        where: {
          organizationId,
          isDefault: true,
        },
      });

      // If no default stage exists, use the first stage (by order) that isn't being deleted
      if (!defaultStage) {
        defaultStage = await this.prisma.dealStage.findFirst({
          where: {
            organizationId,
            id: { not: id },
          },
          orderBy: { order: 'asc' },
        });
      }

      if (!defaultStage) {
        throw new BadRequestException(
          'Cannot delete the only stage. Create another stage first.',
        );
      }

      // Move all deals to the default stage and recalculate weighted values
      await this.prisma.deal.updateMany({
        where: {
          stageId: id,
          organizationId,
        },
        data: {
          stageId: defaultStage.id,
          probability: defaultStage.probability,
        },
      });

      // Update weighted values for moved deals (need to do individually)
      const movedDeals = await this.prisma.deal.findMany({
        where: {
          stageId: defaultStage.id,
          organizationId,
        },
      });

      for (const deal of movedDeals) {
        const weightedValue =
          (Number(deal.value) * defaultStage.probability) / 100;
        await this.prisma.deal.update({
          where: { id: deal.id },
          data: { weightedValue },
        });
      }
    }

    await this.prisma.dealStage.delete({
      where: { id },
    });

    return { message: 'Stage deleted successfully' };
  }

  /**
   * Reorder stages - update the order of multiple stages at once
   */
  async reorder(stageOrders: { id: string; order: number }[], user: JwtPayload) {
    const { organizationId } = user;

    // Verify all stages belong to the organization
    const stageIds = stageOrders.map((s) => s.id);
    const existingStages = await this.prisma.dealStage.findMany({
      where: {
        id: { in: stageIds },
        organizationId,
      },
    });

    if (existingStages.length !== stageIds.length) {
      throw new NotFoundException('One or more stages not found');
    }

    // Update all stages in a transaction
    await this.prisma.$transaction(
      stageOrders.map(({ id, order }) =>
        this.prisma.dealStage.update({
          where: { id },
          data: { order },
        }),
      ),
    );

    // Return the updated stages
    return this.findAll(user);
  }

  /**
   * Set a stage as the default stage
   */
  async setDefault(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const stage = await this.prisma.dealStage.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!stage) {
      throw new NotFoundException('Deal stage not found');
    }

    // Remove default from all other stages
    await this.prisma.dealStage.updateMany({
      where: {
        organizationId,
        isDefault: true,
      },
      data: { isDefault: false },
    });

    // Set this stage as default
    const updatedStage = await this.prisma.dealStage.update({
      where: { id },
      data: { isDefault: true },
    });

    return updatedStage;
  }
}
