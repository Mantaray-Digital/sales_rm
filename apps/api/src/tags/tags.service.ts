import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Injectable()
export class TagsService {
  constructor(private prisma: PrismaService) {}

  async findAll(user: JwtPayload) {
    return this.prisma.tag.findMany({
      where: {
        organizationId: user.organizationId,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  async findOne(id: string, user: JwtPayload) {
    const tag = await this.prisma.tag.findFirst({
      where: {
        id,
        organizationId: user.organizationId,
      },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    return tag;
  }

  async create(dto: CreateTagDto, user: JwtPayload) {
    // Check if tag with same name already exists
    const existing = await this.prisma.tag.findFirst({
      where: {
        organizationId: user.organizationId,
        name: dto.name,
      },
    });

    if (existing) {
      throw new ConflictException('A tag with this name already exists');
    }

    return this.prisma.tag.create({
      data: {
        organizationId: user.organizationId,
        name: dto.name,
        color: dto.color || '#3b82f6',
      },
    });
  }

  async update(id: string, dto: UpdateTagDto, user: JwtPayload) {
    // Verify tag exists and belongs to organization
    await this.findOne(id, user);

    // Check if new name conflicts with existing tag
    if (dto.name) {
      const existing = await this.prisma.tag.findFirst({
        where: {
          organizationId: user.organizationId,
          name: dto.name,
          NOT: { id },
        },
      });

      if (existing) {
        throw new ConflictException('A tag with this name already exists');
      }
    }

    return this.prisma.tag.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string, user: JwtPayload) {
    // Verify tag exists and belongs to organization
    await this.findOne(id, user);

    // Delete the tag (this will cascade delete ContactTag, AccountTag, DealTag relations)
    await this.prisma.tag.delete({
      where: { id },
    });

    return { success: true };
  }
}
