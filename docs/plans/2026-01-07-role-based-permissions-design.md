# Role-Based Permissions System Design

## Overview

Replace hardcoded ADMIN/MANAGER/REP roles with a flexible custom roles system where admins can create roles with granular, scoped permissions.

## Data Model

### New Tables

```prisma
model Role {
  id             String           @id @default(uuid())
  organizationId String
  organization   Organization     @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  name           String
  description    String?
  isDefault      Boolean          @default(false)
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt

  permissions    RolePermission[]
  users          User[]

  @@unique([organizationId, name])
  @@index([organizationId])
  @@map("roles")
}

model RolePermission {
  id         String @id @default(uuid())
  roleId     String
  role       Role   @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission String
  scope      String // "own", "team", "all"

  @@unique([roleId, permission])
  @@index([roleId])
  @@map("role_permissions")
}
```

### User Model Changes

```prisma
model User {
  // ... existing fields
  roleId    String
  role      Role     @relation(fields: [roleId], references: [id])
  isOwner   Boolean  @default(false)  // Protected super admin, can't lose access
}
```

### Remove

- `enum Role { ADMIN, MANAGER, REP }` - deleted entirely

## Permissions

### Entity Permissions (with scope: own/team/all)

| Entity | Permissions |
|--------|-------------|
| Contacts | `contacts.create`, `contacts.read`, `contacts.update`, `contacts.delete` |
| Accounts | `accounts.create`, `accounts.read`, `accounts.update`, `accounts.delete` |
| Deals | `deals.create`, `deals.read`, `deals.update`, `deals.delete`, `deals.close` |
| Activities | `activities.create`, `activities.read`, `activities.update`, `activities.delete` |
| Tasks | `tasks.create`, `tasks.read`, `tasks.update`, `tasks.delete` |

### Admin Permissions (no scope, yes/no)

| Category | Permissions |
|----------|-------------|
| Team | `team.manage`, `team.invite` |
| Roles | `roles.manage` |
| Settings | `settings.organization`, `settings.automation`, `settings.approvals` |
| Bulk | `bulk.delete`, `bulk.reassign`, `bulk.import` |

## Default Roles

Created for each organization during migration:

### Admin
- All permissions with `all` scope
- All admin permissions

### Manager
- All entity permissions with `team` scope
- `team.invite`
- `settings.approvals`

### Sales Rep
- `*.create` with `own` scope
- `*.read` with `own` scope
- `*.update` with `own` scope
- NO delete permissions

## Migration Strategy

1. Create `Role` and `RolePermission` tables
2. Add `roleId` (nullable) and `isOwner` columns to `User`
3. For each organization:
   - Create 3 default roles with permissions
   - Find org creator (first ADMIN user), set `isOwner = true`
   - Map users: ADMIN → Admin role, MANAGER → Manager role, REP → Sales Rep role
4. Remove old `role` enum column from User
5. Make `roleId` required

## API Implementation

### PermissionsService

```typescript
@Injectable()
export class PermissionsService {
  constructor(private prisma: PrismaService) {}

  async hasPermission(
    userId: string,
    permission: string,
    resourceOwnerId?: string,
    resourceTeamId?: string
  ): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: { include: { permissions: true } } }
    });

    // Owner bypasses all checks
    if (user.isOwner) return true;

    const perm = user.role.permissions.find(p => p.permission === permission);
    if (!perm) return false;

    // Check scope
    switch (perm.scope) {
      case 'all': return true;
      case 'team': return this.isInSameTeam(userId, resourceOwnerId);
      case 'own': return userId === resourceOwnerId;
      default: return false;
    }
  }

  async requirePermission(
    userId: string,
    permission: string,
    resourceOwnerId?: string,
    resourceTeamId?: string
  ): Promise<void> {
    const allowed = await this.hasPermission(userId, permission, resourceOwnerId, resourceTeamId);
    if (!allowed) {
      throw new ForbiddenException(`Permission denied: ${permission}`);
    }
  }
}
```

### Usage in Services

```typescript
// Before (scattered checks)
if (user.role !== 'ADMIN') {
  throw new ForbiddenException('Only admins can...');
}

// After (centralized)
await this.permissions.requirePermission(user.sub, 'contacts.delete', contact.ownerId);
```

## UI

### Settings > Roles (`/settings/roles`)

**Role List:**
- Table: Name, Description, Users count, Actions
- Default roles marked (can edit, can't delete)
- Create Role button

**Role Editor:**
- Name, description fields
- Default checkbox
- Permission matrix (entities × scopes)
- Admin permissions checkboxes

### Team Management Changes

- Role dropdown replaces ADMIN/MANAGER/REP selector
- Owner badge (immutable)

### Safeguards

- Warning when removing `roles.manage` from own role
- Can't delete role with assigned users
- Can't modify owner permissions
- Can't demote owner

## Files to Modify

### API
- `prisma/schema.prisma` - new tables, user changes
- `src/permissions/` - new module (service, guard, decorator)
- `src/roles/` - new module (CRUD for roles)
- `src/contacts/contacts.service.ts` - use PermissionsService
- `src/accounts/accounts.service.ts` - use PermissionsService
- `src/deals/deals.service.ts` - use PermissionsService
- `src/activities/activities.service.ts` - use PermissionsService
- `src/tasks/tasks.service.ts` - use PermissionsService
- `src/teams/teams.service.ts` - use PermissionsService
- `src/auth/` - include role permissions in JWT/session

### Web
- `src/app/(app)/settings/roles/` - new page
- `src/app/(app)/settings/teams/` - update role selector
- `src/components/shell/AppShellWrapper.tsx` - permission-based nav
- `src/auth.config.ts` - include permissions in session

## Implementation Status

### Completed ✅
- Database schema (Role, RolePermission tables)
- Migration from legacy ADMIN/MANAGER/REP roles
- PermissionsService with scope-based checks
- Roles CRUD UI (`/settings/roles`)
- Team management updated to use custom roles
- Invitation system updated for custom roles
- Backend permission enforcement in contacts service

### TODO 🚧
- **Frontend permission-based UI restrictions** - Hide/disable buttons and UI elements based on user permissions (e.g., hide "Create Contact" button if user lacks `contacts.create` permission)
- Add permission checks to accounts, deals, activities, tasks services
- Permission-based navigation hiding in AppShellWrapper
