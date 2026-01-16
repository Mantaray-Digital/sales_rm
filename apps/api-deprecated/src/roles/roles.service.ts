import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions';
import { CreateRoleDto, UpdateRoleDto } from './dto';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Injectable()
export class RolesService {
  constructor(
    private prisma: PrismaService,
    private permissions: PermissionsService,
  ) {}

  async findAll(user: JwtPayload) {
    return this.prisma.role.findMany({
      where: { organizationId: user.organizationId },
      include: {
        permissions: true,
        _count: { select: { users: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string, user: JwtPayload) {
    const role = await this.prisma.role.findFirst({
      where: { id, organizationId: user.organizationId },
      include: { permissions: true, _count: { select: { users: true } } },
    });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async create(dto: CreateRoleDto, user: JwtPayload) {
    await this.permissions.requirePermission(user.sub, 'roles.manage');

    return this.prisma.role.create({
      data: {
        organizationId: user.organizationId,
        name: dto.name,
        description: dto.description,
        isDefault: dto.isDefault || false,
        permissions: {
          create: dto.permissions.map((p) => ({
            permission: p.permission,
            scope: p.scope,
          })),
        },
      },
      include: { permissions: true },
    });
  }

  async update(id: string, dto: UpdateRoleDto, user: JwtPayload) {
    await this.permissions.requirePermission(user.sub, 'roles.manage');

    await this.findOne(id, user);

    // If updating permissions, delete old and create new
    if (dto.permissions) {
      await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
    }

    return this.prisma.role.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        isDefault: dto.isDefault,
        ...(dto.permissions && {
          permissions: {
            create: dto.permissions.map((p) => ({
              permission: p.permission,
              scope: p.scope,
            })),
          },
        }),
      },
      include: { permissions: true },
    });
  }

  async delete(id: string, user: JwtPayload) {
    await this.permissions.requirePermission(user.sub, 'roles.manage');

    const role = await this.findOne(id, user);

    // Can't delete role with users
    if (role._count.users > 0) {
      throw new BadRequestException(
        'Cannot delete role with assigned users. Reassign users first.',
      );
    }

    return this.prisma.role.delete({ where: { id } });
  }
}
