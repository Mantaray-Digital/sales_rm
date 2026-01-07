# Role-Based Permissions Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace hardcoded ADMIN/MANAGER/REP roles with custom roles and granular scoped permissions.

**Architecture:** New Role and RolePermission tables, PermissionsService for centralized checks, migration to convert existing users, UI for role management.

**Tech Stack:** Prisma, NestJS, Next.js 15, TypeScript

---

## Batch 1: Database & Core Infrastructure

### Task 1.1: Add Role and RolePermission Models to Schema

**Files:**
- Modify: `apps/api/prisma/schema.prisma`

**Step 1: Add Role model after Organization model**

Add this after the Organization model in schema.prisma:

```prisma
model Role {
  id             String           @id @default(uuid())
  organizationId String
  name           String
  description    String?
  isDefault      Boolean          @default(false)
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt
  organization   Organization     @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  permissions    RolePermission[]
  users          User[]

  @@unique([organizationId, name])
  @@index([organizationId])
  @@map("roles")
}

model RolePermission {
  id         String @id @default(uuid())
  roleId     String
  permission String
  scope      String
  role       Role   @relation(fields: [roleId], references: [id], onDelete: Cascade)

  @@unique([roleId, permission])
  @@index([roleId])
  @@map("role_permissions")
}
```

**Step 2: Update Organization model to add roles relation**

Add to Organization model:
```prisma
roles               Role[]
```

**Step 3: Update User model**

Add new fields to User model:
```prisma
customRoleId        String?
customRole          Role?            @relation(fields: [customRoleId], references: [id])
isOwner             Boolean          @default(false)
```

Keep the existing `role` enum field for now (we'll remove it after migration).

**Step 4: Verify schema is valid**

Run: `cd apps/api && npx prisma validate`
Expected: "The schema is valid."

**Step 5: Commit**

```bash
git add apps/api/prisma/schema.prisma
git commit -m "feat(api): add Role and RolePermission models to schema"
```

---

### Task 1.2: Create Database Migration

**Files:**
- Create: `apps/api/prisma/migrations/[timestamp]_add_custom_roles/migration.sql`

**Step 1: Generate migration**

Run: `cd apps/api && npx prisma migrate dev --name add_custom_roles`

**Step 2: Verify migration created**

Check that migration file exists in `apps/api/prisma/migrations/`

**Step 3: Commit**

```bash
git add apps/api/prisma/migrations/
git commit -m "feat(api): add custom roles migration"
```

---

### Task 1.3: Create Permission Constants

**Files:**
- Create: `apps/api/src/permissions/permissions.constants.ts`

**Step 1: Create constants file**

```typescript
export const SCOPED_PERMISSIONS = [
  'contacts.create',
  'contacts.read',
  'contacts.update',
  'contacts.delete',
  'accounts.create',
  'accounts.read',
  'accounts.update',
  'accounts.delete',
  'deals.create',
  'deals.read',
  'deals.update',
  'deals.delete',
  'deals.close',
  'activities.create',
  'activities.read',
  'activities.update',
  'activities.delete',
  'tasks.create',
  'tasks.read',
  'tasks.update',
  'tasks.delete',
] as const;

export const ADMIN_PERMISSIONS = [
  'team.manage',
  'team.invite',
  'roles.manage',
  'settings.organization',
  'settings.automation',
  'settings.approvals',
  'bulk.delete',
  'bulk.reassign',
  'bulk.import',
] as const;

export const SCOPES = ['own', 'team', 'all'] as const;

export type ScopedPermission = (typeof SCOPED_PERMISSIONS)[number];
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];
export type Permission = ScopedPermission | AdminPermission;
export type Scope = (typeof SCOPES)[number];

export const DEFAULT_ROLES = {
  ADMIN: {
    name: 'Admin',
    description: 'Full access to all features',
    permissions: [
      ...SCOPED_PERMISSIONS.map((p) => ({ permission: p, scope: 'all' as Scope })),
      ...ADMIN_PERMISSIONS.map((p) => ({ permission: p, scope: 'all' as Scope })),
    ],
  },
  MANAGER: {
    name: 'Manager',
    description: 'Team management and oversight',
    permissions: [
      ...SCOPED_PERMISSIONS.map((p) => ({ permission: p, scope: 'team' as Scope })),
      { permission: 'team.invite', scope: 'all' as Scope },
      { permission: 'settings.approvals', scope: 'all' as Scope },
    ],
  },
  REP: {
    name: 'Sales Rep',
    description: 'Standard sales representative access',
    permissions: [
      { permission: 'contacts.create', scope: 'own' as Scope },
      { permission: 'contacts.read', scope: 'own' as Scope },
      { permission: 'contacts.update', scope: 'own' as Scope },
      { permission: 'accounts.create', scope: 'own' as Scope },
      { permission: 'accounts.read', scope: 'own' as Scope },
      { permission: 'accounts.update', scope: 'own' as Scope },
      { permission: 'deals.create', scope: 'own' as Scope },
      { permission: 'deals.read', scope: 'own' as Scope },
      { permission: 'deals.update', scope: 'own' as Scope },
      { permission: 'deals.close', scope: 'own' as Scope },
      { permission: 'activities.create', scope: 'own' as Scope },
      { permission: 'activities.read', scope: 'own' as Scope },
      { permission: 'activities.update', scope: 'own' as Scope },
      { permission: 'tasks.create', scope: 'own' as Scope },
      { permission: 'tasks.read', scope: 'own' as Scope },
      { permission: 'tasks.update', scope: 'own' as Scope },
    ],
  },
};
```

**Step 2: Commit**

```bash
git add apps/api/src/permissions/
git commit -m "feat(api): add permission constants and default role definitions"
```

---

### Task 1.4: Create PermissionsService

**Files:**
- Create: `apps/api/src/permissions/permissions.service.ts`

**Step 1: Create the service**

```typescript
import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Permission } from './permissions.constants';
import { ADMIN_PERMISSIONS } from './permissions.constants';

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
    if (ADMIN_PERMISSIONS.includes(permission as any)) {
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
        // Check if resource owner is in same team
        const resourceOwner = await this.prisma.user.findUnique({
          where: { id: resourceOwnerId },
          select: { teamId: true },
        });
        return resourceOwner?.teamId === userTeamId;
      default:
        return false;
    }
  }

  // Backward compatibility during migration
  private legacyRoleCheck(
    role: string,
    permission: Permission,
    userId: string,
    resourceOwnerId?: string,
  ): boolean {
    if (role === 'ADMIN') return true;
    if (role === 'MANAGER') {
      // Managers can do most things at team level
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
      // Return all permissions with 'all' scope
      return [
        ...require('./permissions.constants').SCOPED_PERMISSIONS.map((p: string) => ({
          permission: p,
          scope: 'all',
        })),
        ...require('./permissions.constants').ADMIN_PERMISSIONS.map((p: string) => ({
          permission: p,
          scope: 'all',
        })),
      ];
    }
    if (!user.customRole) return [];

    return user.customRole.permissions.map((p) => ({
      permission: p.permission,
      scope: p.scope,
    }));
  }
}
```

**Step 2: Commit**

```bash
git add apps/api/src/permissions/permissions.service.ts
git commit -m "feat(api): add PermissionsService for centralized permission checks"
```

---

### Task 1.5: Create Permissions Module

**Files:**
- Create: `apps/api/src/permissions/permissions.module.ts`
- Create: `apps/api/src/permissions/index.ts`
- Modify: `apps/api/src/app.module.ts`

**Step 1: Create module file**

```typescript
import { Global, Module } from '@nestjs/common';
import { PermissionsService } from './permissions.service';

@Global()
@Module({
  providers: [PermissionsService],
  exports: [PermissionsService],
})
export class PermissionsModule {}
```

**Step 2: Create index.ts**

```typescript
export * from './permissions.service';
export * from './permissions.constants';
export * from './permissions.module';
```

**Step 3: Add to AppModule**

Add import and include in imports array:
```typescript
import { PermissionsModule } from './permissions';
// In imports array:
PermissionsModule,
```

**Step 4: Verify compilation**

Run: `cd apps/api && npm run build`
Expected: Build succeeds

**Step 5: Commit**

```bash
git add apps/api/src/permissions/ apps/api/src/app.module.ts
git commit -m "feat(api): add PermissionsModule and register globally"
```

---

### Task 1.6: Create Data Migration Script

**Files:**
- Create: `apps/api/scripts/migrate-to-custom-roles.ts`

**Step 1: Create migration script**

```typescript
import { PrismaClient } from '@prisma/client';
import { DEFAULT_ROLES } from '../src/permissions/permissions.constants';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting role migration...');

  const organizations = await prisma.organization.findMany();
  console.log(`Found ${organizations.length} organizations to migrate`);

  for (const org of organizations) {
    console.log(`\nMigrating organization: ${org.name} (${org.id})`);

    // Create default roles for this organization
    const roles: Record<string, string> = {};

    for (const [key, roleData] of Object.entries(DEFAULT_ROLES)) {
      const existingRole = await prisma.role.findUnique({
        where: { organizationId_name: { organizationId: org.id, name: roleData.name } },
      });

      if (existingRole) {
        roles[key] = existingRole.id;
        console.log(`  Role "${roleData.name}" already exists`);
        continue;
      }

      const role = await prisma.role.create({
        data: {
          organizationId: org.id,
          name: roleData.name,
          description: roleData.description,
          isDefault: key === 'REP',
          permissions: {
            create: roleData.permissions.map((p) => ({
              permission: p.permission,
              scope: p.scope,
            })),
          },
        },
      });
      roles[key] = role.id;
      console.log(`  Created role "${roleData.name}" with ${roleData.permissions.length} permissions`);
    }

    // Find first admin user to mark as owner
    const firstAdmin = await prisma.user.findFirst({
      where: { organizationId: org.id, role: 'ADMIN', deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });

    if (firstAdmin) {
      await prisma.user.update({
        where: { id: firstAdmin.id },
        data: { isOwner: true },
      });
      console.log(`  Marked ${firstAdmin.email} as owner`);
    }

    // Migrate users to custom roles
    const users = await prisma.user.findMany({
      where: { organizationId: org.id, deletedAt: null },
    });

    for (const user of users) {
      const customRoleId = roles[user.role];
      if (customRoleId) {
        await prisma.user.update({
          where: { id: user.id },
          data: { customRoleId },
        });
      }
    }
    console.log(`  Migrated ${users.length} users to custom roles`);
  }

  console.log('\nMigration complete!');
}

main()
  .catch((e) => {
    console.error('Migration failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```

**Step 2: Run migration script**

Run: `cd apps/api && npx ts-node scripts/migrate-to-custom-roles.ts`

**Step 3: Verify migration**

Run: `cd apps/api && npx prisma studio`
Check that roles and role_permissions tables have data.

**Step 4: Commit**

```bash
git add apps/api/scripts/migrate-to-custom-roles.ts
git commit -m "feat(api): add data migration script for custom roles"
```

---

## Batch 2: Update Services to Use Permissions

### Task 2.1: Update ContactsService

**Files:**
- Modify: `apps/api/src/contacts/contacts.service.ts`
- Modify: `apps/api/src/contacts/contacts.module.ts`

**Step 1: Add PermissionsService to constructor**

```typescript
import { PermissionsService } from '../permissions';

constructor(
  private prisma: PrismaService,
  private permissions: PermissionsService,
) {}
```

**Step 2: Update delete method**

Replace the delete method's permission check:
```typescript
async delete(id: string, user: JwtPayload) {
  const contact = await this.findOne(id, user);

  await this.permissions.requirePermission(
    user.sub,
    'contacts.delete',
    contact.ownerId,
  );

  return this.prisma.contact.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
```

**Step 3: Update bulkDelete method**

```typescript
async bulkDelete(ids: string[], user: JwtPayload) {
  await this.permissions.requirePermission(user.sub, 'bulk.delete');
  // ... rest of method
}
```

**Step 4: Verify compilation**

Run: `cd apps/api && npm run build`

**Step 5: Commit**

```bash
git add apps/api/src/contacts/
git commit -m "feat(api): use PermissionsService in ContactsService"
```

---

### Task 2.2: Update AccountsService

**Files:**
- Modify: `apps/api/src/accounts/accounts.service.ts`

**Step 1: Add PermissionsService and update delete**

Same pattern as ContactsService:
- Add PermissionsService to constructor
- Update delete method to use `permissions.requirePermission('accounts.delete', account.ownerId)`
- Update bulkDelete to use `permissions.requirePermission('bulk.delete')`
- Update bulkUpdateOwner to use `permissions.requirePermission('bulk.reassign')`

**Step 2: Verify and commit**

```bash
git add apps/api/src/accounts/
git commit -m "feat(api): use PermissionsService in AccountsService"
```

---

### Task 2.3: Update DealsService

**Files:**
- Modify: `apps/api/src/deals/deals.service.ts`

**Step 1: Add PermissionsService and update methods**

- Add to constructor
- Update delete: `permissions.requirePermission('deals.delete', deal.ownerId)`
- Update close: `permissions.requirePermission('deals.close', deal.ownerId)`
- Update bulkDelete: `permissions.requirePermission('bulk.delete')`

**Step 2: Verify and commit**

```bash
git add apps/api/src/deals/
git commit -m "feat(api): use PermissionsService in DealsService"
```

---

### Task 2.4: Update ActivitiesService

**Files:**
- Modify: `apps/api/src/activities/activities.service.ts`

**Step 1: Add PermissionsService and update delete**

- Add to constructor
- Update delete: `permissions.requirePermission('activities.delete', activity.userId)`

**Step 2: Verify and commit**

```bash
git add apps/api/src/activities/
git commit -m "feat(api): use PermissionsService in ActivitiesService"
```

---

### Task 2.5: Update TeamsService

**Files:**
- Modify: `apps/api/src/teams/teams.service.ts`

**Step 1: Replace hardcoded role checks with permission checks**

Replace `if (user.role !== 'ADMIN')` patterns:
- `updateOrganization`: `permissions.requirePermission('settings.organization')`
- `createTeam`, `deleteTeam`: `permissions.requirePermission('team.manage')`
- `createInvitation`, `revokeInvitation`: `permissions.requirePermission('team.invite')`
- `createUser`, `deleteUser`, `updateUserRole`: `permissions.requirePermission('team.manage')`

**Step 2: Verify and commit**

```bash
git add apps/api/src/teams/
git commit -m "feat(api): use PermissionsService in TeamsService"
```

---

## Batch 3: Roles CRUD API

### Task 3.1: Create RolesService

**Files:**
- Create: `apps/api/src/roles/roles.service.ts`
- Create: `apps/api/src/roles/dto/index.ts`

**Step 1: Create DTOs**

```typescript
// dto/index.ts
import { IsString, IsOptional, IsBoolean, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PermissionDto {
  @IsString()
  permission: string;

  @IsString()
  scope: string;
}

export class CreateRoleDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermissionDto)
  permissions: PermissionDto[];
}

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermissionDto)
  permissions?: PermissionDto[];
}
```

**Step 2: Create service**

```typescript
// roles.service.ts
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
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

    const role = await this.findOne(id, user);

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
```

**Step 3: Commit**

```bash
git add apps/api/src/roles/
git commit -m "feat(api): add RolesService for role CRUD"
```

---

### Task 3.2: Create RolesController

**Files:**
- Create: `apps/api/src/roles/roles.controller.ts`

**Step 1: Create controller**

```typescript
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto, UpdateRoleDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Controller('roles')
@UseGuards(JwtAuthGuard)
export class RolesController {
  constructor(private rolesService: RolesService) {}

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.rolesService.findAll(user);
  }

  @Get('permissions')
  getPermissions() {
    const { SCOPED_PERMISSIONS, ADMIN_PERMISSIONS, SCOPES } = require('../permissions/permissions.constants');
    return {
      scopedPermissions: SCOPED_PERMISSIONS,
      adminPermissions: ADMIN_PERMISSIONS,
      scopes: SCOPES,
    };
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.rolesService.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateRoleDto, @CurrentUser() user: JwtPayload) {
    return this.rolesService.create(dto, user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.rolesService.update(id, dto, user);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.rolesService.delete(id, user);
  }
}
```

**Step 2: Commit**

```bash
git add apps/api/src/roles/roles.controller.ts
git commit -m "feat(api): add RolesController"
```

---

### Task 3.3: Create RolesModule and Register

**Files:**
- Create: `apps/api/src/roles/roles.module.ts`
- Create: `apps/api/src/roles/index.ts`
- Modify: `apps/api/src/app.module.ts`

**Step 1: Create module**

```typescript
import { Module } from '@nestjs/common';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';

@Module({
  controllers: [RolesController],
  providers: [RolesService],
  exports: [RolesService],
})
export class RolesModule {}
```

**Step 2: Create index.ts**

```typescript
export * from './roles.module';
export * from './roles.service';
```

**Step 3: Add to AppModule**

```typescript
import { RolesModule } from './roles';
// In imports array:
RolesModule,
```

**Step 4: Verify compilation**

Run: `cd apps/api && npm run build`

**Step 5: Commit**

```bash
git add apps/api/src/roles/ apps/api/src/app.module.ts
git commit -m "feat(api): register RolesModule"
```

---

## Batch 4: Frontend UI

### Task 4.1: Add Roles API Client

**Files:**
- Create: `apps/web/src/app/(app)/settings/roles/actions.ts`

**Step 1: Create server actions**

```typescript
'use server';

import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api-client';

export async function getRoles() {
  return api.get('/roles');
}

export async function getRole(id: string) {
  return api.get(`/roles/${id}`);
}

export async function getPermissions() {
  return api.get('/roles/permissions');
}

export async function createRole(data: any) {
  const result = await api.post('/roles', data);
  revalidatePath('/settings/roles');
  return result;
}

export async function updateRole(id: string, data: any) {
  const result = await api.patch(`/roles/${id}`, data);
  revalidatePath('/settings/roles');
  return result;
}

export async function deleteRole(id: string) {
  const result = await api.delete(`/roles/${id}`);
  revalidatePath('/settings/roles');
  return result;
}
```

**Step 2: Commit**

```bash
git add apps/web/src/app/(app)/settings/roles/
git commit -m "feat(web): add roles API actions"
```

---

### Task 4.2: Create Roles List Page

**Files:**
- Create: `apps/web/src/app/(app)/settings/roles/page.tsx`

**Step 1: Create page**

```typescript
import { api } from '@/lib/api-client';
import { RolesClient } from './RolesClient';

export default async function RolesPage() {
  const [roles, permissions] = await Promise.all([
    api.get('/roles'),
    api.get('/roles/permissions'),
  ]);

  return <RolesClient roles={roles} permissions={permissions} />;
}
```

**Step 2: Commit**

```bash
git add apps/web/src/app/(app)/settings/roles/page.tsx
git commit -m "feat(web): add roles list page"
```

---

### Task 4.3: Create RolesClient Component

**Files:**
- Create: `apps/web/src/app/(app)/settings/roles/RolesClient.tsx`

**Step 1: Create client component**

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, Users, Shield, ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { createRole, updateRole, deleteRole } from './actions';

interface Role {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  _count: { users: number };
  permissions: { permission: string; scope: string }[];
}

interface RolesClientProps {
  roles: Role[];
  permissions: {
    scopedPermissions: string[];
    adminPermissions: string[];
    scopes: string[];
  };
}

export function RolesClient({ roles: initialRoles, permissions }: RolesClientProps) {
  const router = useRouter();
  const [roles, setRoles] = useState(initialRoles);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this role?')) return;
    try {
      await deleteRole(id);
      setRoles(roles.filter((r) => r.id !== id));
    } catch (error: any) {
      alert(error.message || 'Failed to delete role');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center gap-4 mb-4">
            <Link
              href="/settings"
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
                <Shield className="w-6 h-6 text-orange-500" />
                Role Management
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Create and manage custom roles with specific permissions
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsCreating(true)}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create Role
          </button>
        </div>
      </div>

      {/* Roles List */}
      <div className="max-w-4xl mx-auto px-6 py-6">
        <div className="space-y-3">
          {roles.map((role) => (
            <div
              key={role.id}
              className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {role.name}
                    </h3>
                    {role.isDefault && (
                      <span className="px-2 py-0.5 text-xs bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400 rounded">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-zinc-500 mt-1">{role.description}</p>
                  <div className="flex items-center gap-4 mt-2 text-sm text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {role._count.users} users
                    </span>
                    <span>{role.permissions.length} permissions</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditingRole(role)}
                    className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(role.id)}
                    disabled={role._count.users > 0}
                    className="p-2 hover:bg-red-100 dark:hover:bg-red-950 text-red-600 rounded-lg disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal for create/edit would go here */}
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add apps/web/src/app/(app)/settings/roles/RolesClient.tsx
git commit -m "feat(web): add RolesClient component"
```

---

### Task 4.4: Add Roles to Settings Navigation

**Files:**
- Modify: `apps/web/src/app/(app)/settings/page.tsx`

**Step 1: Add Roles link to settingsLinks array**

Add after "Team Management":
```typescript
{
  href: '/settings/roles',
  icon: Shield,
  title: 'Roles & Permissions',
  description: 'Create custom roles and manage permissions',
  adminOnly: true,
},
```

**Step 2: Import Shield icon**

Add to imports: `Shield`

**Step 3: Commit**

```bash
git add apps/web/src/app/(app)/settings/page.tsx
git commit -m "feat(web): add Roles to settings navigation"
```

---

### Task 4.5: Update Team Management Role Selector

**Files:**
- Modify: `apps/web/src/app/(app)/settings/teams/TeamsManagementClient.tsx`

**Step 1: Update to use custom roles dropdown**

Replace the hardcoded ADMIN/MANAGER/REP select with a dropdown that fetches roles from the API.

**Step 2: Commit**

```bash
git add apps/web/src/app/(app)/settings/teams/
git commit -m "feat(web): update team management to use custom roles"
```

---

## Batch 5: Auth Integration

### Task 5.1: Update JWT Payload Interface

**Files:**
- Modify: `apps/api/src/auth/interfaces/jwt-payload.interface.ts`

**Step 1: Add permissions to interface**

```typescript
export interface JwtPayload {
  sub: string;
  organizationId: string;
  role: string; // Keep for backward compat
  isOwner: boolean;
  permissions: { permission: string; scope: string }[];
  iat?: number;
  exp?: number;
}
```

**Step 2: Commit**

```bash
git add apps/api/src/auth/
git commit -m "feat(api): add permissions to JWT payload"
```

---

### Task 5.2: Update Auth Service to Include Permissions

**Files:**
- Modify: `apps/api/src/auth/auth.service.ts`

**Step 1: Include permissions when generating tokens**

Update `generateTokens` to include user's permissions from their role.

**Step 2: Update `refreshToken` to include permissions**

**Step 3: Commit**

```bash
git add apps/api/src/auth/auth.service.ts
git commit -m "feat(api): include permissions in auth tokens"
```

---

### Task 5.3: Update Frontend Auth Config

**Files:**
- Modify: `apps/web/src/auth.config.ts`

**Step 1: Include permissions in session**

Update JWT callback to include permissions, and session callback to expose them.

**Step 2: Commit**

```bash
git add apps/web/src/auth.config.ts
git commit -m "feat(web): include permissions in NextAuth session"
```

---

### Task 5.4: Update AppShellWrapper for Permission-Based Nav

**Files:**
- Modify: `apps/web/src/components/shell/AppShellWrapper.tsx`

**Step 1: Update navigation to use permissions**

Replace `isManagerOrAdmin` with permission checks from session.

**Step 2: Commit**

```bash
git add apps/web/src/components/shell/AppShellWrapper.tsx
git commit -m "feat(web): use permissions for navigation visibility"
```

---

## Final Steps

### Task 6.1: Run Full Test

**Step 1: Start API server**

Run: `cd apps/api && npm run start:dev`

**Step 2: Start web server**

Run: `cd apps/web && npm run dev`

**Step 3: Test scenarios**

1. Login as admin - verify full access
2. Create new role with limited permissions
3. Assign role to user
4. Login as that user - verify limited access
5. Try to delete as REP - verify denied

---

### Task 6.2: Final Commit

```bash
git add -A
git commit -m "feat: complete role-based permissions system

- Custom roles replace hardcoded ADMIN/MANAGER/REP
- Scoped permissions (own/team/all) for entity operations
- Admin permissions for settings and bulk operations
- Protected owner who can't lose access
- Settings > Roles UI for role management
- Migration script for existing users

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```
