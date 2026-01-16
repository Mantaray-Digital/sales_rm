import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

// Default reasons to seed for new organizations
const DEFAULT_WON_REASONS = [
  { name: 'Better product fit', category: 'Product' },
  { name: 'Competitive pricing', category: 'Pricing' },
  { name: 'Strong relationship', category: 'Relationship' },
  { name: 'Faster implementation', category: 'Product' },
  { name: 'Better support/service', category: 'Service' },
  { name: 'Brand reputation', category: 'Brand' },
  { name: 'Feature advantage', category: 'Product' },
  { name: 'Executive sponsorship', category: 'Relationship' },
];

const DEFAULT_LOST_REASONS = [
  { name: 'Price too high', category: 'Pricing' },
  { name: 'Chose competitor', category: 'Competition' },
  { name: 'No budget', category: 'Budget' },
  { name: 'Project cancelled', category: 'Timing' },
  { name: 'No decision made', category: 'Timing' },
  { name: 'Missing features', category: 'Product' },
  { name: 'Poor timing', category: 'Timing' },
  { name: 'Lost contact', category: 'Relationship' },
  { name: 'Went with internal solution', category: 'Competition' },
  { name: 'Bad fit', category: 'Product' },
];

@Injectable()
export class ReasonsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all won reasons for an organization
   * Seeds default reasons if none exist
   */
  async getWonReasons(user: JwtPayload) {
    const { organizationId } = user;

    // Check if reasons exist
    const existingReasons = await this.prisma.wonReason.findMany({
      where: { organizationId },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    // Seed defaults if none exist
    if (existingReasons.length === 0) {
      await this.seedWonReasons(organizationId);
      return this.prisma.wonReason.findMany({
        where: { organizationId },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      });
    }

    return existingReasons;
  }

  /**
   * Get all lost reasons for an organization
   * Seeds default reasons if none exist
   */
  async getLostReasons(user: JwtPayload) {
    const { organizationId } = user;

    // Check if reasons exist
    const existingReasons = await this.prisma.lostReason.findMany({
      where: { organizationId },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    // Seed defaults if none exist
    if (existingReasons.length === 0) {
      await this.seedLostReasons(organizationId);
      return this.prisma.lostReason.findMany({
        where: { organizationId },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      });
    }

    return existingReasons;
  }

  /**
   * Create a won reason
   */
  async createWonReason(
    data: { name: string; category?: string },
    user: JwtPayload,
  ) {
    const { organizationId } = user;

    // Check for duplicate
    const existing = await this.prisma.wonReason.findFirst({
      where: {
        organizationId,
        name: { equals: data.name, mode: 'insensitive' },
      },
    });

    if (existing) {
      throw new BadRequestException('A won reason with this name already exists');
    }

    return this.prisma.wonReason.create({
      data: {
        organizationId,
        name: data.name,
        category: data.category || null,
      },
    });
  }

  /**
   * Create a lost reason
   */
  async createLostReason(
    data: { name: string; category?: string },
    user: JwtPayload,
  ) {
    const { organizationId } = user;

    // Check for duplicate
    const existing = await this.prisma.lostReason.findFirst({
      where: {
        organizationId,
        name: { equals: data.name, mode: 'insensitive' },
      },
    });

    if (existing) {
      throw new BadRequestException('A lost reason with this name already exists');
    }

    return this.prisma.lostReason.create({
      data: {
        organizationId,
        name: data.name,
        category: data.category || null,
      },
    });
  }

  /**
   * Update a won reason
   */
  async updateWonReason(
    id: string,
    data: { name?: string; category?: string },
    user: JwtPayload,
  ) {
    const { organizationId } = user;

    const reason = await this.prisma.wonReason.findFirst({
      where: { id, organizationId },
    });

    if (!reason) {
      throw new NotFoundException('Won reason not found');
    }

    // Check for duplicate name if updating name
    if (data.name && data.name !== reason.name) {
      const existing = await this.prisma.wonReason.findFirst({
        where: {
          organizationId,
          name: { equals: data.name, mode: 'insensitive' },
          id: { not: id },
        },
      });

      if (existing) {
        throw new BadRequestException('A won reason with this name already exists');
      }
    }

    return this.prisma.wonReason.update({
      where: { id },
      data: {
        name: data.name,
        category: data.category,
      },
    });
  }

  /**
   * Update a lost reason
   */
  async updateLostReason(
    id: string,
    data: { name?: string; category?: string },
    user: JwtPayload,
  ) {
    const { organizationId } = user;

    const reason = await this.prisma.lostReason.findFirst({
      where: { id, organizationId },
    });

    if (!reason) {
      throw new NotFoundException('Lost reason not found');
    }

    // Check for duplicate name if updating name
    if (data.name && data.name !== reason.name) {
      const existing = await this.prisma.lostReason.findFirst({
        where: {
          organizationId,
          name: { equals: data.name, mode: 'insensitive' },
          id: { not: id },
        },
      });

      if (existing) {
        throw new BadRequestException('A lost reason with this name already exists');
      }
    }

    return this.prisma.lostReason.update({
      where: { id },
      data: {
        name: data.name,
        category: data.category,
      },
    });
  }

  /**
   * Delete a won reason
   */
  async deleteWonReason(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const reason = await this.prisma.wonReason.findFirst({
      where: { id, organizationId },
      include: { _count: { select: { deals: true } } },
    });

    if (!reason) {
      throw new NotFoundException('Won reason not found');
    }

    // Check if reason is in use
    if (reason._count.deals > 0) {
      throw new BadRequestException(
        `Cannot delete: ${reason._count.deals} deal(s) are using this reason`,
      );
    }

    await this.prisma.wonReason.delete({ where: { id } });
    return { message: 'Won reason deleted successfully' };
  }

  /**
   * Delete a lost reason
   */
  async deleteLostReason(id: string, user: JwtPayload) {
    const { organizationId } = user;

    const reason = await this.prisma.lostReason.findFirst({
      where: { id, organizationId },
      include: { _count: { select: { deals: true } } },
    });

    if (!reason) {
      throw new NotFoundException('Lost reason not found');
    }

    // Check if reason is in use
    if (reason._count.deals > 0) {
      throw new BadRequestException(
        `Cannot delete: ${reason._count.deals} deal(s) are using this reason`,
      );
    }

    await this.prisma.lostReason.delete({ where: { id } });
    return { message: 'Lost reason deleted successfully' };
  }

  /**
   * Seed default won reasons for an organization
   */
  private async seedWonReasons(organizationId: string) {
    await this.prisma.wonReason.createMany({
      data: DEFAULT_WON_REASONS.map((reason) => ({
        organizationId,
        ...reason,
      })),
    });
  }

  /**
   * Seed default lost reasons for an organization
   */
  private async seedLostReasons(organizationId: string) {
    await this.prisma.lostReason.createMany({
      data: DEFAULT_LOST_REASONS.map((reason) => ({
        organizationId,
        ...reason,
      })),
    });
  }
}
