import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ADMIN_PERMISSIONS, SCOPED_PERMISSIONS } from './permissions.constants';
import type { Permission } from './permissions.constants';

@Injectable()
export class PermissionsService {
  constructor(private prisma: PrismaService) {}

  async hasPermission(
    userId: string,
    permission: Permission,
    resourceOwnerId?: string,
  ): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        customRole: { include: { permissions: true } },
        team: true,
      },
    });

    if (!user) return false;

    // Owner bypasses all checks
    if (user.isOwner) return true;

    // If no custom role assigned, fall back to legacy role check
    if (!user.customRole) {
      return this.legacyRoleCheck(user.role, permission, userId, resourceOwnerId);
    }

    const perm = user.customRole.permissions.find(
      (p) => p.permission === permission,
    );
    if (!perm) return false;

    // Admin permissions don't need scope check
    if ((ADMIN_PERMISSIONS as readonly string[]).includes(permission)) {
      return true;
    }

    // Check scope for entity permissions
    return this.checkScope(perm.scope, userId, resourceOwnerId, user.teamId);
  }

  async requirePermission(
    userId: string,
    permission: Permission,
    resourceOwnerId?: string,
  ): Promise<void> {
    const allowed = await this.hasPermission(userId, permission, resourceOwnerId);
    if (!allowed) {
      throw new ForbiddenException(`Permission denied: ${permission}`);
    }
  }

  private async checkScope(
    scope: string,
    userId: string,
    resourceOwnerId?: string,
    userTeamId?: string | null,
  ): Promise<boolean> {
    switch (scope) {
      case 'all':
        return true;
      case 'own':
        return userId === resourceOwnerId;
      case 'team':
        if (!resourceOwnerId) return true;
        if (userId === resourceOwnerId) return true;
        const resourceOwner = await this.prisma.user.findUnique({
          where: { id: resourceOwnerId },
          select: { teamId: true },
        });
        return resourceOwner?.teamId === userTeamId;
      default:
        return false;
    }
  }

  private legacyRoleCheck(
    role: string,
    permission: Permission,
    userId: string,
    resourceOwnerId?: string,
  ): boolean {
    if (role === 'ADMIN') return true;
    if (role === 'MANAGER') {
      if (permission.includes('delete')) {
        return userId === resourceOwnerId;
      }
      return true;
    }
    // REP - no delete, only own resources
    if (permission.includes('delete')) return false;
    return !resourceOwnerId || userId === resourceOwnerId;
  }

  async getUserPermissions(userId: string): Promise<{ permission: string; scope: string }[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        customRole: { include: { permissions: true } },
      },
    });

    if (!user) return [];
    if (user.isOwner) {
      return [
        ...SCOPED_PERMISSIONS.map((p) => ({ permission: p, scope: 'all' })),
        ...ADMIN_PERMISSIONS.map((p) => ({ permission: p, scope: 'all' })),
      ];
    }
    if (!user.customRole) return [];

    return user.customRole.permissions.map((p) => ({
      permission: p.permission,
      scope: p.scope,
    }));
  }
}
