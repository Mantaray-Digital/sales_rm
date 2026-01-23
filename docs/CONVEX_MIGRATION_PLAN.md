# SalesRM: Elysia to Convex Migration Plan

## Executive Summary

This document provides a complete migration plan to transition the SalesRM CRM backend from **Elysia (Bun + PostgreSQL/Prisma)** to **Convex** with full feature parity.

### Key Decisions
| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Authentication** | Convex Auth | Native integration, email/password provider |
| **Real-time** | Full real-time | Native Convex subscriptions on all queries - perfect for team collaboration |
| **File Storage** | Convex Storage | Built-in file handling for attachments/screenshots |
| **Email Delivery** | Resend via Actions | Keep existing email infrastructure |
| **Google OAuth** | Phase 2 | Defer to after initial migration |

### Migration Metrics
| Metric | Count |
|--------|-------|
| API Endpoints | 163 |
| Database Models | 53 |
| Cron Jobs | 5 |
| Route Files | 20 |
| Total Lines of Code | ~6,500 |

---

## Table of Contents

1. [Current Architecture Analysis](#1-current-architecture-analysis)
2. [Target Architecture](#2-target-architecture)
3. [Complete Endpoint Inventory](#3-complete-endpoint-inventory)
4. [Database Schema Mapping](#4-database-schema-mapping)
5. [Migration Phases](#5-migration-phases)
6. [Implementation Details](#6-implementation-details)
7. [Risk Mitigation](#7-risk-mitigation)
8. [Testing Strategy](#8-testing-strategy)
9. [Rollback Plan](#9-rollback-plan)

---

## 1. Current Architecture Analysis

### 1.1 Technology Stack
```
Current Stack:
├── Runtime: Bun
├── Framework: Elysia
├── Database: PostgreSQL
├── ORM: Prisma v5.22.0
├── Auth: JWT (custom implementation)
├── Email: Resend
└── Cron: Croner
```

### 1.2 File Structure
```
apps/api-elysia/
├── src/
│   ├── index.ts                    # Main app entry
│   ├── db.ts                       # Prisma client + soft delete middleware
│   ├── auth/
│   │   ├── routes.ts               # register, login, refresh
│   │   ├── password-reset-routes.ts # forgot-password, reset-password
│   │   └── plugin.ts               # JWT middleware
│   ├── contacts/routes.ts          # 10 endpoints
│   ├── accounts/routes.ts          # 8 endpoints
│   ├── deals/routes.ts             # 16 endpoints
│   ├── deal-stages/routes.ts       # 6 endpoints
│   ├── leads/routes.ts             # 15 endpoints
│   ├── lead-stages/routes.ts       # 7 endpoints
│   ├── forms/routes.ts             # 14 + 2 public endpoints
│   ├── activities/routes.ts        # 7 endpoints
│   ├── tasks/routes.ts             # 8 endpoints
│   ├── tags/routes.ts              # 5 endpoints
│   ├── teams/routes.ts             # 14 endpoints
│   ├── invitations/routes.ts       # 3 + 2 public endpoints
│   ├── roles/routes.ts             # 6 endpoints
│   ├── dashboard/routes.ts         # 4 endpoints
│   ├── notifications/routes.ts     # 6 endpoints
│   ├── email-templates/routes.ts   # 6 endpoints
│   ├── email-sequences/routes.ts   # 15 endpoints
│   ├── team-activity/routes.ts     # 3 endpoints
│   ├── health/routes.ts            # 5 endpoints
│   ├── jobs/scheduler.ts           # 5 cron jobs
│   └── types/permissions.ts        # RBAC definitions
└── prisma/
    └── schema.prisma               # 53 models, 1,448 lines
```

### 1.3 Authentication System
- **Registration**: Creates organization + admin user + default roles + default stages
- **Login**: Email/password → JWT access token (15min) + refresh token (7 days)
- **JWT Payload**: `{ sub: userId, organizationId, role, customRoleId, isOwner }`
- **RBAC Scopes**: `own`, `team`, `all`

### 1.4 Multi-Tenancy Pattern
All queries are scoped by `organizationId`. RBAC applies additional filters:
- **ADMIN**: See all org data
- **MANAGER**: See own + team data
- **REP**: See only own data

### 1.5 Soft Deletes
Models with soft deletes (have `deletedAt` field):
1. `User`
2. `Team`
3. `Contact`
4. `Account`
5. `Deal`
6. `Activity`
7. `Lead`
8. `Task`
9. `Touchpoint`
10. `Feedback`

---

## 2. Target Architecture

### 2.1 Convex Stack
```
Target Stack:
├── Runtime: Convex
├── Database: Convex (built-in)
├── Auth: Convex Auth (email/password)
├── Real-time: Native subscriptions
├── File Storage: Convex Storage
├── Email: Resend via Actions
└── Cron: Convex Crons
```

### 2.2 Target File Structure
```
apps/convex/
├── convex/
│   ├── schema.ts                   # All 53 tables
│   ├── auth.config.ts              # Convex Auth config
│   ├── auth.ts                     # Auth tables
│   ├── _generated/                 # Auto-generated
│   │
│   ├── lib/
│   │   ├── utils.ts                # Helper functions
│   │   └── rbac.ts                 # RBAC helpers
│   │
│   ├── contacts/
│   │   ├── queries.ts              # list, get, search
│   │   └── mutations.ts            # create, update, delete, bulk*
│   │
│   ├── accounts/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── deals/
│   │   ├── queries.ts              # list, get, pipeline
│   │   └── mutations.ts            # CRUD, move, close, reopen
│   │
│   ├── deal-stages/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── leads/
│   │   ├── queries.ts              # list, get, pipeline, stats
│   │   └── mutations.ts            # CRUD, convert/*, bulk/*
│   │
│   ├── lead-stages/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── forms/
│   │   ├── queries.ts
│   │   ├── mutations.ts
│   │   └── http.ts                 # Public endpoints (httpAction)
│   │
│   ├── activities/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── tasks/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── tags/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── teams/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── invitations/
│   │   ├── queries.ts
│   │   ├── mutations.ts
│   │   └── http.ts                 # Public endpoints
│   │
│   ├── roles/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── dashboard/
│   │   └── queries.ts
│   │
│   ├── notifications/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── email-templates/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── email-sequences/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── team-activity/
│   │   └── queries.ts
│   │
│   ├── storage/
│   │   ├── queries.ts
│   │   └── mutations.ts
│   │
│   ├── actions/
│   │   └── email.ts                # Resend integration
│   │
│   ├── crons.ts                    # 5 scheduled jobs
│   └── http.ts                     # Route definitions
│
└── package.json
```

---

## 3. Complete Endpoint Inventory

### 3.1 Auth Module (6 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| POST | `/auth/register` | Convex Auth | Creates org + user + defaults |
| POST | `/auth/login` | Convex Auth | Email/password |
| POST | `/auth/refresh` | Convex Auth | Native token refresh |
| POST | `/auth/forgot-password` | `mutations/forgotPassword` | Sends email via action |
| POST | `/auth/reset-password` | `mutations/resetPassword` | |
| GET | `/auth/validate-reset-token` | `queries/validateResetToken` | |

### 3.2 Contacts Module (10 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/contacts` | `queries/list` | With pagination, filters, RBAC |
| GET | `/contacts/:id` | `queries/get` | Includes relations |
| POST | `/contacts` | `mutations/create` | With tags |
| PATCH | `/contacts/:id` | `mutations/update` | |
| DELETE | `/contacts/:id` | `mutations/remove` | Soft delete |
| POST | `/contacts/bulk/delete` | `mutations/bulkDelete` | |
| POST | `/contacts/bulk/tags` | `mutations/bulkTags` | |
| POST | `/contacts/bulk/owner` | `mutations/bulkOwner` | |
| POST | `/contacts/import` | `mutations/import` | CSV file upload |

### 3.3 Accounts Module (8 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/accounts` | `queries/list` | |
| GET | `/accounts/:id` | `queries/get` | |
| POST | `/accounts` | `mutations/create` | |
| PATCH | `/accounts/:id` | `mutations/update` | |
| DELETE | `/accounts/:id` | `mutations/remove` | Soft delete |
| POST | `/accounts/bulk/delete` | `mutations/bulkDelete` | |
| POST | `/accounts/bulk/tags` | `mutations/bulkTags` | |
| POST | `/accounts/bulk/owner` | `mutations/bulkOwner` | |

### 3.4 Deals Module (16 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/deals` | `queries/list` | |
| GET | `/deals/pipeline` | `queries/pipeline` | Kanban data |
| GET | `/deals/won-reasons` | `queries/wonReasons` | |
| GET | `/deals/lost-reasons` | `queries/lostReasons` | |
| POST | `/deals/won-reasons` | `mutations/createWonReason` | |
| PATCH | `/deals/won-reasons/:id` | `mutations/updateWonReason` | |
| DELETE | `/deals/won-reasons/:id` | `mutations/deleteWonReason` | |
| POST | `/deals/lost-reasons` | `mutations/createLostReason` | |
| PATCH | `/deals/lost-reasons/:id` | `mutations/updateLostReason` | |
| DELETE | `/deals/lost-reasons/:id` | `mutations/deleteLostReason` | |
| GET | `/deals/:id` | `queries/get` | |
| POST | `/deals` | `mutations/create` | |
| PATCH | `/deals/:id` | `mutations/update` | |
| PATCH | `/deals/:id/move` | `mutations/move` | Stage change |
| POST | `/deals/:id/close` | `mutations/close` | WON/LOST |
| POST | `/deals/:id/reopen` | `mutations/reopen` | |
| DELETE | `/deals/:id` | `mutations/remove` | Soft delete |

### 3.5 Deal Stages Module (6 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/deal-stages` | `queries/list` | |
| GET | `/deal-stages/:id` | `queries/get` | |
| POST | `/deal-stages` | `mutations/create` | |
| PATCH | `/deal-stages/:id` | `mutations/update` | |
| DELETE | `/deal-stages/:id` | `mutations/remove` | Check for deals first |
| POST | `/deal-stages/reorder` | `mutations/reorder` | |

### 3.6 Leads Module (15 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/leads` | `queries/list` | |
| GET | `/leads/pipeline` | `queries/pipeline` | Kanban data |
| GET | `/leads/stats` | `queries/stats` | Aggregations |
| GET | `/leads/:id` | `queries/get` | |
| POST | `/leads` | `mutations/create` | |
| PATCH | `/leads/:id` | `mutations/update` | |
| PATCH | `/leads/:id/stage` | `mutations/moveStage` | Creates activity |
| PATCH | `/leads/:id/score` | `mutations/updateScore` | |
| PATCH | `/leads/:id/owner` | `mutations/assignOwner` | |
| POST | `/leads/:id/convert/contact` | `mutations/convertToContact` | |
| POST | `/leads/:id/convert/deal` | `mutations/convertToDeal` | Creates contact + deal |
| DELETE | `/leads/:id` | `mutations/remove` | Soft delete |
| POST | `/leads/bulk/stage` | `mutations/bulkMoveStage` | |
| POST | `/leads/bulk/owner` | `mutations/bulkAssign` | |
| POST | `/leads/bulk/delete` | `mutations/bulkDelete` | |

### 3.7 Lead Stages Module (7 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| POST | `/lead-stages/init` | `mutations/init` | Create defaults |
| GET | `/lead-stages` | `queries/list` | |
| GET | `/lead-stages/:id` | `queries/get` | |
| POST | `/lead-stages` | `mutations/create` | |
| PATCH | `/lead-stages/:id` | `mutations/update` | |
| DELETE | `/lead-stages/:id` | `mutations/remove` | |
| POST | `/lead-stages/reorder` | `mutations/reorder` | |

### 3.8 Forms Module (14 + 2 public endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/forms` | `queries/list` | |
| GET | `/forms/:id` | `queries/get` | |
| POST | `/forms` | `mutations/create` | |
| PATCH | `/forms/:id` | `mutations/update` | |
| DELETE | `/forms/:id` | `mutations/remove` | |
| POST | `/forms/:id/duplicate` | `mutations/duplicate` | |
| GET | `/forms/:id/fields` | `queries/getFields` | |
| POST | `/forms/:id/fields` | `mutations/createField` | |
| PATCH | `/forms/:id/fields/:fieldId` | `mutations/updateField` | |
| DELETE | `/forms/:id/fields/:fieldId` | `mutations/deleteField` | |
| POST | `/forms/:id/fields/reorder` | `mutations/reorderFields` | |
| GET | `/forms/:id/submissions` | `queries/getSubmissions` | |
| GET | `/forms/:id/analytics` | `queries/getAnalytics` | |
| **PUBLIC** | | | |
| GET | `/public/forms/:slug` | `http: GET /forms/:slug` | No auth required |
| POST | `/public/forms/:slug/submit` | `http: POST /forms/:slug` | Creates lead |

### 3.9 Activities Module (7 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/activities` | `queries/list` | |
| GET | `/activities/team` | `queries/teamFeed` | |
| GET | `/activities/deal/:dealId` | `queries/byDeal` | |
| GET | `/activities/:id` | `queries/get` | |
| POST | `/activities` | `mutations/create` | |
| PATCH | `/activities/:id` | `mutations/update` | |
| DELETE | `/activities/:id` | `mutations/remove` | |

### 3.10 Tasks Module (8 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/tasks` | `queries/list` | |
| GET | `/tasks/my` | `queries/myTasks` | Current user's tasks |
| GET | `/tasks/:id` | `queries/get` | |
| POST | `/tasks` | `mutations/create` | |
| PATCH | `/tasks/:id` | `mutations/update` | |
| POST | `/tasks/:id/complete` | `mutations/complete` | |
| POST | `/tasks/:id/snooze` | `mutations/snooze` | |
| DELETE | `/tasks/:id` | `mutations/remove` | Soft delete |

### 3.11 Tags Module (5 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/tags` | `queries/list` | |
| GET | `/tags/:id` | `queries/get` | |
| POST | `/tags` | `mutations/create` | |
| PATCH | `/tags/:id` | `mutations/update` | |
| DELETE | `/tags/:id` | `mutations/remove` | |

### 3.12 Teams Module (14 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/teams/organization` | `queries/getOrganization` | |
| PATCH | `/teams/organization` | `mutations/updateOrganization` | |
| GET | `/teams` | `queries/list` | |
| GET | `/teams/:id` | `queries/get` | |
| POST | `/teams` | `mutations/create` | |
| PATCH | `/teams/:id` | `mutations/update` | |
| DELETE | `/teams/:id` | `mutations/remove` | |
| POST | `/teams/:id/members` | `mutations/addMember` | |
| DELETE | `/teams/:id/members/:userId` | `mutations/removeMember` | |
| GET | `/teams/users` | `queries/listUsers` | |
| POST | `/teams/users` | `mutations/inviteUser` | |
| PATCH | `/teams/users/:id/role` | `mutations/updateUserRole` | |
| DELETE | `/teams/users/:id` | `mutations/deleteUser` | Soft delete |
| GET | `/teams/invitations` | `queries/listInvitations` | |
| DELETE | `/teams/invitations/:id` | `mutations/deleteInvitation` | |

### 3.13 Invitations Module (3 + 2 public endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/invitations` | `queries/list` | |
| POST | `/invitations` | `mutations/create` | Sends email |
| DELETE | `/invitations/:id` | `mutations/cancel` | |
| **PUBLIC** | | | |
| GET | `/invitations/:token` | `http: GET /invitations/:token` | No auth |
| POST | `/invitations/:token/accept` | `http: POST /invitations/:token` | Creates user |

### 3.14 Roles Module (6 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/roles` | `queries/list` | |
| GET | `/roles/permissions` | `queries/getPermissions` | Static data |
| GET | `/roles/:id` | `queries/get` | |
| POST | `/roles` | `mutations/create` | |
| PATCH | `/roles/:id` | `mutations/update` | |
| DELETE | `/roles/:id` | `mutations/remove` | Check users first |

### 3.15 Dashboard Module (4 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/dashboard` | `queries/overview` | Main dashboard |
| GET | `/dashboard/pipeline` | `queries/pipeline` | Pipeline view |
| GET | `/dashboard/activity` | `queries/activitySummary` | |
| GET | `/dashboard/stats` | `queries/stats` | Detailed stats |

### 3.16 Notifications Module (6 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/notifications` | `queries/list` | |
| GET | `/notifications/unread-count` | `queries/unreadCount` | |
| GET | `/notifications/count` | `queries/count` | |
| PATCH | `/notifications/:id/read` | `mutations/markRead` | |
| POST | `/notifications/mark-all-read` | `mutations/markAllRead` | |
| DELETE | `/notifications/:id` | `mutations/remove` | |

### 3.17 Email Templates Module (6 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/email-templates` | `queries/list` | |
| GET | `/email-templates/:id` | `queries/get` | |
| POST | `/email-templates` | `mutations/create` | |
| PATCH | `/email-templates/:id` | `mutations/update` | |
| DELETE | `/email-templates/:id` | `mutations/remove` | |
| POST | `/email-templates/:id/preview` | `mutations/preview` | Render with data |

### 3.18 Email Sequences Module (15 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/email-sequences` | `queries/list` | |
| GET | `/email-sequences/:id` | `queries/get` | |
| POST | `/email-sequences` | `mutations/create` | |
| PATCH | `/email-sequences/:id` | `mutations/update` | |
| DELETE | `/email-sequences/:id` | `mutations/remove` | |
| POST | `/email-sequences/:id/activate` | `mutations/activate` | |
| POST | `/email-sequences/:id/pause` | `mutations/pause` | |
| GET | `/email-sequences/:id/steps` | `queries/getSteps` | |
| POST | `/email-sequences/:id/steps` | `mutations/createStep` | |
| PATCH | `/email-sequences/:id/steps/:stepId` | `mutations/updateStep` | |
| DELETE | `/email-sequences/:id/steps/:stepId` | `mutations/deleteStep` | |
| POST | `/email-sequences/:id/steps/reorder` | `mutations/reorderSteps` | |
| POST | `/email-sequences/:id/enroll` | `mutations/enrollLeads` | |
| DELETE | `/email-sequences/:id/enrollments/:enrollmentId` | `mutations/unenroll` | |
| GET | `/email-sequences/:id/enrollments` | `queries/getEnrollments` | |

### 3.19 Team Activity Module (3 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/team-activity` | `queries/list` | Audit trail |
| GET | `/team-activity/summary` | `queries/summary` | By user/type/action |
| GET | `/team-activity/members` | `queries/members` | Filter options |

### 3.20 Health Module (5 endpoints)
| Method | Endpoint | Convex Function | Notes |
|--------|----------|-----------------|-------|
| GET | `/health/live` | `http: GET /health/live` | |
| POST | `/health/echo` | `http: POST /health/echo` | Debug |
| GET | `/health/ready` | `http: GET /health/ready` | |
| GET | `/health` | `http: GET /health` | |
| POST | `/health/migrate-lead-stages` | `mutations/migrateLeadStages` | One-time |

---

## 4. Database Schema Mapping

### 4.1 Complete Convex Schema (53 Tables)

```typescript
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ============================================
  // ORGANIZATION & USERS
  // ============================================
  organizations: defineTable({
    name: v.string(),
    timezone: v.string(),
    currency: v.string(),
    dateFormat: v.string(),
    plan: v.union(v.literal("FREE"), v.literal("PRO"), v.literal("ENTERPRISE")),
    status: v.union(v.literal("ACTIVE"), v.literal("SUSPENDED"), v.literal("CANCELLED")),
    userLimit: v.number(),
    logoUrl: v.optional(v.string()),
  }),

  users: defineTable({
    organizationId: v.id("organizations"),
    teamId: v.optional(v.id("teams")),
    email: v.string(),
    passwordHash: v.optional(v.string()),
    name: v.string(),
    role: v.union(v.literal("ADMIN"), v.literal("MANAGER"), v.literal("REP")),
    customRoleId: v.optional(v.id("roles")),
    isOwner: v.boolean(),
    avatarUrl: v.optional(v.string()),
    lastLoginAt: v.optional(v.number()),
    tokenVersion: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_organization", ["organizationId"])
    .index("by_organization_team", ["organizationId", "teamId"]),

  passwordResets: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    email: v.string(),
    token: v.string(),
    expiresAt: v.number(),
    usedAt: v.optional(v.number()),
  })
    .index("by_token", ["token"])
    .index("by_email", ["email"]),

  oauthProviders: defineTable({
    userId: v.id("users"),
    provider: v.string(),
    providerId: v.string(),
    email: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_provider", ["provider", "providerId"]),

  // ============================================
  // ROLES & PERMISSIONS
  // ============================================
  roles: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    isDefault: v.boolean(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_name", ["organizationId", "name"]),

  rolePermissions: defineTable({
    roleId: v.id("roles"),
    permission: v.string(),
    scope: v.union(v.literal("own"), v.literal("team"), v.literal("all")),
  })
    .index("by_role", ["roleId"]),

  // ============================================
  // TEAMS
  // ============================================
  teams: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    managerId: v.id("users"),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_manager", ["managerId"]),

  // ============================================
  // CONTACTS
  // ============================================
  contacts: defineTable({
    organizationId: v.id("organizations"),
    accountId: v.optional(v.id("accounts")),
    ownerId: v.id("users"),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    title: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    status: v.union(
      v.literal("LEAD"),
      v.literal("PROSPECT"),
      v.literal("CLIENT"),
      v.literal("INACTIVE")
    ),
    leadSourceId: v.optional(v.id("leadSources")),
    isPrimary: v.boolean(),
    linkedinUrl: v.optional(v.string()),
    twitterUrl: v.optional(v.string()),
    createdBy: v.id("users"),
    updatedBy: v.id("users"),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_owner", ["organizationId", "ownerId"])
    .index("by_organization_account", ["organizationId", "accountId"])
    .index("by_email", ["email"]),

  contactTags: defineTable({
    contactId: v.id("contacts"),
    tagId: v.id("tags"),
  })
    .index("by_contact", ["contactId"])
    .index("by_tag", ["tagId"]),

  // ============================================
  // ACCOUNTS
  // ============================================
  accounts: defineTable({
    organizationId: v.id("organizations"),
    ownerId: v.id("users"),
    name: v.string(),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
    phone: v.optional(v.string()),
    addressStreet: v.optional(v.string()),
    addressCity: v.optional(v.string()),
    addressState: v.optional(v.string()),
    addressZip: v.optional(v.string()),
    addressCountry: v.optional(v.string()),
    employeeCount: v.optional(v.number()),
    annualRevenue: v.optional(v.number()),
    healthScore: v.optional(v.number()),
    healthScoreUpdatedAt: v.optional(v.number()),
    createdBy: v.id("users"),
    updatedBy: v.id("users"),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_owner", ["organizationId", "ownerId"])
    .index("by_name", ["name"]),

  accountTags: defineTable({
    accountId: v.id("accounts"),
    tagId: v.id("tags"),
  })
    .index("by_account", ["accountId"])
    .index("by_tag", ["tagId"]),

  // ============================================
  // DEALS
  // ============================================
  deals: defineTable({
    organizationId: v.id("organizations"),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    ownerId: v.id("users"),
    stageId: v.id("dealStages"),
    leadSourceId: v.optional(v.id("leadSources")),
    name: v.string(),
    value: v.number(),
    currency: v.string(),
    probability: v.number(),
    weightedValue: v.number(),
    expectedCloseDate: v.optional(v.number()),
    actualCloseDate: v.optional(v.number()),
    status: v.union(v.literal("OPEN"), v.literal("WON"), v.literal("LOST")),
    temperature: v.union(v.literal("HOT"), v.literal("WARM"), v.literal("COLD")),
    priority: v.union(v.literal("HIGH"), v.literal("MEDIUM"), v.literal("LOW")),
    reasonId: v.optional(v.id("dealReasons")),
    closedAt: v.optional(v.number()),
    lastActivityAt: v.optional(v.number()),
    description: v.optional(v.string()),
    notes: v.optional(v.string()),
    position: v.optional(v.number()),
    createdBy: v.id("users"),
    updatedBy: v.id("users"),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_organization_owner", ["organizationId", "ownerId"])
    .index("by_organization_stage", ["organizationId", "stageId"])
    .index("by_name", ["name"]),

  dealStages: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    probability: v.number(),
    order: v.number(),
    color: v.string(),
    isDefault: v.boolean(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_order", ["organizationId", "order"]),

  dealReasons: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    type: v.union(v.literal("WON"), v.literal("LOST")),
    category: v.optional(v.string()),
  })
    .index("by_organization_type", ["organizationId", "type"]),

  dealTags: defineTable({
    dealId: v.id("deals"),
    tagId: v.id("tags"),
  })
    .index("by_deal", ["dealId"])
    .index("by_tag", ["tagId"]),

  // ============================================
  // LEADS
  // ============================================
  leads: defineTable({
    organizationId: v.id("organizations"),
    stageId: v.id("leadStages"),
    ownerId: v.optional(v.id("users")),
    leadSourceId: v.optional(v.id("leadSources")),
    formId: v.optional(v.id("forms")),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    website: v.optional(v.string()),
    score: v.number(),
    status: v.union(
      v.literal("NEW"),
      v.literal("CONTACTED"),
      v.literal("QUALIFIED"),
      v.literal("CONVERTED"),
      v.literal("LOST")
    ),
    temperature: v.union(v.literal("HOT"), v.literal("WARM"), v.literal("COLD")),
    priority: v.union(v.literal("HIGH"), v.literal("MEDIUM"), v.literal("LOW")),
    customFields: v.optional(v.any()),
    notes: v.optional(v.string()),
    utmSource: v.optional(v.string()),
    utmMedium: v.optional(v.string()),
    utmCampaign: v.optional(v.string()),
    utmContent: v.optional(v.string()),
    utmTerm: v.optional(v.string()),
    referrer: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    convertedAt: v.optional(v.number()),
    convertedToContactId: v.optional(v.id("contacts")),
    convertedToDealId: v.optional(v.id("deals")),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_stage", ["organizationId", "stageId"])
    .index("by_organization_owner", ["organizationId", "ownerId"])
    .index("by_email", ["email"]),

  leadStages: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    order: v.number(),
    color: v.string(),
    isDefault: v.boolean(),
    isConvertible: v.boolean(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_order", ["organizationId", "order"]),

  leadSources: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    type: v.string(),
  })
    .index("by_organization", ["organizationId"]),

  leadTags: defineTable({
    leadId: v.id("leads"),
    tagId: v.id("tags"),
  })
    .index("by_lead", ["leadId"])
    .index("by_tag", ["tagId"]),

  // ============================================
  // FORMS
  // ============================================
  forms: defineTable({
    organizationId: v.id("organizations"),
    stageId: v.id("leadStages"),
    name: v.string(),
    description: v.optional(v.string()),
    slug: v.string(),
    isActive: v.boolean(),
    isPublic: v.boolean(),
    submitButtonText: v.string(),
    successMessage: v.optional(v.string()),
    successRedirectUrl: v.optional(v.string()),
    defaultOwnerId: v.optional(v.id("users")),
    defaultTeamId: v.optional(v.id("teams")),
    primaryColor: v.string(),
    backgroundColor: v.string(),
    logoUrl: v.optional(v.string()),
    landingPageEnabled: v.boolean(),
    landingPageTitle: v.optional(v.string()),
    landingPageSubtitle: v.optional(v.string()),
    landingPageContent: v.optional(v.string()),
    embedEnabled: v.boolean(),
    embedAllowedDomains: v.array(v.string()),
    trackingEnabled: v.boolean(),
    facebookPixelId: v.optional(v.string()),
    googleAnalyticsId: v.optional(v.string()),
    googleTagManagerId: v.optional(v.string()),
    customTrackingCode: v.optional(v.string()),
    viewCount: v.number(),
    submissionCount: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_slug", ["slug"]),

  formFields: defineTable({
    formId: v.id("forms"),
    key: v.string(),
    label: v.string(),
    type: v.string(),
    placeholder: v.optional(v.string()),
    helpText: v.optional(v.string()),
    defaultValue: v.optional(v.string()),
    options: v.optional(v.any()),
    isRequired: v.boolean(),
    minLength: v.optional(v.number()),
    maxLength: v.optional(v.number()),
    minValue: v.optional(v.number()),
    maxValue: v.optional(v.number()),
    pattern: v.optional(v.string()),
    order: v.number(),
    width: v.number(),
    isHidden: v.boolean(),
    conditions: v.optional(v.any()),
  })
    .index("by_form", ["formId"]),

  formSubmissions: defineTable({
    formId: v.id("forms"),
    leadId: v.optional(v.id("leads")),
    data: v.any(),
    utmSource: v.optional(v.string()),
    utmMedium: v.optional(v.string()),
    utmCampaign: v.optional(v.string()),
    utmContent: v.optional(v.string()),
    utmTerm: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    referrer: v.optional(v.string()),
    deviceType: v.optional(v.string()),
    timeToComplete: v.optional(v.number()),
    submittedAt: v.number(),
  })
    .index("by_form", ["formId"]),

  // ============================================
  // ACTIVITIES
  // ============================================
  activities: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    type: v.string(),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    leadId: v.optional(v.id("leads")),
    subject: v.string(),
    description: v.string(),
    outcome: v.optional(v.union(v.literal("POSITIVE"), v.literal("NEUTRAL"), v.literal("NEGATIVE"))),
    duration: v.optional(v.number()),
    occurredAt: v.number(),
    editedAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_contact", ["organizationId", "contactId"])
    .index("by_account", ["organizationId", "accountId"])
    .index("by_deal", ["organizationId", "dealId"])
    .index("by_lead", ["organizationId", "leadId"]),

  // ============================================
  // TASKS
  // ============================================
  tasks: defineTable({
    organizationId: v.id("organizations"),
    assigneeId: v.id("users"),
    createdById: v.id("users"),
    templateId: v.optional(v.id("templates")),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    leadId: v.optional(v.id("leads")),
    title: v.string(),
    description: v.optional(v.string()),
    dueDate: v.number(),
    priority: v.union(v.literal("HIGH"), v.literal("MEDIUM"), v.literal("LOW")),
    status: v.union(v.literal("TODO"), v.literal("IN_PROGRESS"), v.literal("COMPLETED")),
    completedAt: v.optional(v.number()),
    reminderSent: v.boolean(),
    escalationLevel: v.number(),
    lastEscalatedAt: v.optional(v.number()),
    skippedReason: v.optional(v.string()),
    snoozedUntil: v.optional(v.number()),
    sourceId: v.optional(v.string()),
    sourceType: v.optional(v.string()),
    updatedBy: v.id("users"),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization_assignee", ["organizationId", "assigneeId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_organization_deal", ["organizationId", "dealId"])
    .index("by_organization_lead", ["organizationId", "leadId"]),

  // ============================================
  // TAGS
  // ============================================
  tags: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    color: v.string(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_name", ["organizationId", "name"]),

  // ============================================
  // NOTIFICATIONS
  // ============================================
  notifications: defineTable({
    userId: v.id("users"),
    type: v.string(),
    title: v.string(),
    message: v.string(),
    link: v.optional(v.string()),
    isRead: v.boolean(),
    readAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_user_unread", ["userId", "isRead"]),

  // ============================================
  // INVITATIONS
  // ============================================
  invitations: defineTable({
    organizationId: v.id("organizations"),
    email: v.string(),
    role: v.union(v.literal("ADMIN"), v.literal("MANAGER"), v.literal("REP")),
    customRoleId: v.optional(v.id("roles")),
    teamId: v.optional(v.id("teams")),
    token: v.string(),
    status: v.union(
      v.literal("PENDING"),
      v.literal("ACCEPTED"),
      v.literal("EXPIRED"),
      v.literal("REVOKED")
    ),
    invitedById: v.id("users"),
    expiresAt: v.number(),
    acceptedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_token", ["token"])
    .index("by_email", ["email"]),

  // ============================================
  // EMAIL TEMPLATES
  // ============================================
  emailTemplates: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    subject: v.string(),
    body: v.string(),
    category: v.optional(v.string()),
    isSystem: v.boolean(),
  })
    .index("by_organization", ["organizationId"]),

  // ============================================
  // EMAIL SEQUENCES
  // ============================================
  emailSequences: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    isActive: v.boolean(),
    trigger: v.union(
      v.literal("MANUAL"),
      v.literal("STAGE_CHANGE"),
      v.literal("TAG_ADDED"),
      v.literal("SCORE_THRESHOLD")
    ),
    triggerConfig: v.optional(v.any()),
  })
    .index("by_organization", ["organizationId"]),

  sequenceSteps: defineTable({
    sequenceId: v.id("emailSequences"),
    templateId: v.id("emailTemplates"),
    order: v.number(),
    delayMinutes: v.number(),
  })
    .index("by_sequence", ["sequenceId"]),

  sequenceEnrollments: defineTable({
    sequenceId: v.id("emailSequences"),
    leadId: v.id("leads"),
    status: v.union(
      v.literal("ACTIVE"),
      v.literal("COMPLETED"),
      v.literal("PAUSED"),
      v.literal("CANCELLED")
    ),
    currentStep: v.number(),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
    pausedAt: v.optional(v.number()),
  })
    .index("by_sequence", ["sequenceId"])
    .index("by_lead", ["leadId"]),

  stepExecutions: defineTable({
    enrollmentId: v.id("sequenceEnrollments"),
    stepId: v.id("sequenceSteps"),
    status: v.union(
      v.literal("PENDING"),
      v.literal("SENT"),
      v.literal("FAILED"),
      v.literal("SKIPPED")
    ),
    scheduledAt: v.number(),
    sentAt: v.optional(v.number()),
    error: v.optional(v.string()),
  })
    .index("by_enrollment", ["enrollmentId"])
    .index("by_scheduled", ["scheduledAt", "status"]),

  // ============================================
  // TEMPLATES & AUTOMATION
  // ============================================
  templates: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    type: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    defaultPriority: v.union(v.literal("HIGH"), v.literal("MEDIUM"), v.literal("LOW")),
  })
    .index("by_organization", ["organizationId"]),

  taskTemplates: defineTable({
    organizationId: v.id("organizations"),
    title: v.string(),
    description: v.optional(v.string()),
    defaultPriority: v.union(v.literal("HIGH"), v.literal("MEDIUM"), v.literal("LOW")),
    defaultDuration: v.optional(v.number()),
    createdById: v.id("users"),
  })
    .index("by_organization", ["organizationId"]),

  triggerRules: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    triggerType: v.union(v.literal("TIME_BASED"), v.literal("EVENT_BASED"), v.literal("KEYWORD")),
    conditions: v.any(),
    taskTemplateId: v.id("taskTemplates"),
    priorityOverride: v.optional(v.union(v.literal("HIGH"), v.literal("MEDIUM"), v.literal("LOW"))),
    dueOffsetMinutes: v.number(),
    isEnabled: v.boolean(),
    createdById: v.id("users"),
  })
    .index("by_organization", ["organizationId"]),

  escalationPolicies: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    thresholds: v.any(),
    isDefault: v.boolean(),
  })
    .index("by_organization", ["organizationId"]),

  // ============================================
  // PLAYBOOKS
  // ============================================
  playbooks: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    isActive: v.boolean(),
    createdById: v.id("users"),
  })
    .index("by_organization", ["organizationId"]),

  playbookStageConfigs: defineTable({
    playbookId: v.id("playbooks"),
    dealStageId: v.id("dealStages"),
    order: v.number(),
  })
    .index("by_playbook", ["playbookId"]),

  playbookSteps: defineTable({
    stageConfigId: v.id("playbookStageConfigs"),
    taskTemplateId: v.id("taskTemplates"),
    order: v.number(),
    dueOffsetMinutes: v.number(),
    relativeTo: v.string(),
  })
    .index("by_stage_config", ["stageConfigId"]),

  // ============================================
  // REMINDERS
  // ============================================
  reminders: defineTable({
    taskId: v.optional(v.id("tasks")),
    touchpointId: v.optional(v.id("touchpoints")),
    sendAt: v.number(),
    sent: v.boolean(),
    sentAt: v.optional(v.number()),
  })
    .index("by_send_at", ["sendAt", "sent"]),

  // ============================================
  // TOUCHPOINTS
  // ============================================
  touchpoints: defineTable({
    organizationId: v.id("organizations"),
    accountId: v.id("accounts"),
    userId: v.id("users"),
    type: v.union(
      v.literal("QBR"),
      v.literal("CHECK_IN"),
      v.literal("SUPPORT_CALL"),
      v.literal("TRAINING"),
      v.literal("REVIEW")
    ),
    subject: v.string(),
    description: v.string(),
    scheduledAt: v.optional(v.number()),
    occurredAt: v.optional(v.number()),
    outcome: v.optional(v.union(v.literal("POSITIVE"), v.literal("NEUTRAL"), v.literal("NEGATIVE"))),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization_account", ["organizationId", "accountId"]),

  // ============================================
  // FEEDBACK
  // ============================================
  feedback: defineTable({
    organizationId: v.id("organizations"),
    contactId: v.id("contacts"),
    accountId: v.optional(v.id("accounts")),
    assigneeId: v.optional(v.id("users")),
    type: v.union(
      v.literal("FEATURE_REQUEST"),
      v.literal("BUG"),
      v.literal("COMPLIMENT"),
      v.literal("QUESTION")
    ),
    title: v.string(),
    description: v.string(),
    priority: v.union(v.literal("LOW"), v.literal("MEDIUM"), v.literal("HIGH"), v.literal("URGENT")),
    status: v.union(
      v.literal("OPEN"),
      v.literal("IN_PROGRESS"),
      v.literal("RESOLVED"),
      v.literal("CLOSED")
    ),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"]),

  comments: defineTable({
    feedbackId: v.id("feedback"),
    userId: v.id("users"),
    content: v.string(),
  })
    .index("by_feedback", ["feedbackId"]),

  // ============================================
  // CLIENT PORTAL
  // ============================================
  clientPortalUpdates: defineTable({
    organizationId: v.id("organizations"),
    accountId: v.id("accounts"),
    title: v.string(),
    message: v.string(),
    isMilestone: v.boolean(),
    publishedAt: v.number(),
  })
    .index("by_account", ["accountId"]),

  portalAccess: defineTable({
    contactId: v.id("contacts"),
    token: v.string(),
    expiresAt: v.optional(v.number()),
    isActive: v.boolean(),
    lastAccessAt: v.optional(v.number()),
  })
    .index("by_contact", ["contactId"])
    .index("by_token", ["token"]),

  // ============================================
  // ATTACHMENTS (File Storage)
  // ============================================
  attachments: defineTable({
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    feedbackId: v.optional(v.id("feedback")),
    filename: v.string(),
    storageId: v.id("_storage"),
    fileSize: v.number(),
    mimeType: v.string(),
    uploadedBy: v.id("users"),
  })
    .index("by_contact", ["contactId"])
    .index("by_account", ["accountId"])
    .index("by_deal", ["dealId"]),

  // ============================================
  // EMAIL THREADS
  // ============================================
  emailThreads: defineTable({
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    subject: v.string(),
    snippet: v.optional(v.string()),
    threadId: v.string(),
    lastMessageAt: v.number(),
  })
    .index("by_contact", ["contactId"])
    .index("by_deal", ["dealId"]),

  // ============================================
  // SAVED FILTERS
  // ============================================
  savedFilters: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    name: v.string(),
    entityType: v.string(),
    filters: v.any(),
    sortBy: v.optional(v.string()),
  })
    .index("by_user", ["userId"]),

  // ============================================
  // IMPORTS
  // ============================================
  imports: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    entityType: v.string(),
    filename: v.string(),
    storageId: v.id("_storage"),
    status: v.union(
      v.literal("PENDING"),
      v.literal("PROCESSING"),
      v.literal("COMPLETED"),
      v.literal("FAILED")
    ),
    totalRows: v.optional(v.number()),
    successRows: v.optional(v.number()),
    errorRows: v.optional(v.number()),
    errorLog: v.optional(v.any()),
    fieldMapping: v.optional(v.any()),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"]),

  // ============================================
  // AUDIT LOGS
  // ============================================
  auditLogs: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    action: v.string(),
    entityType: v.string(),
    entityId: v.string(),
    changes: v.optional(v.any()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_user", ["userId"]),

  // ============================================
  // APPROVAL SYSTEM
  // ============================================
  approvalRules: defineTable({
    organizationId: v.id("organizations"),
    teamId: v.optional(v.id("teams")),
    name: v.string(),
    entityType: v.union(
      v.literal("CONTACT"),
      v.literal("ACCOUNT"),
      v.literal("DEAL"),
      v.literal("ACTIVITY")
    ),
    actionType: v.union(v.literal("CREATE"), v.literal("UPDATE"), v.literal("DELETE")),
    conditions: v.optional(v.any()),
    isEnabled: v.boolean(),
    createdById: v.id("users"),
  })
    .index("by_organization", ["organizationId"]),

  pendingApprovals: defineTable({
    organizationId: v.id("organizations"),
    approvalRuleId: v.id("approvalRules"),
    requesterId: v.id("users"),
    approverId: v.optional(v.id("users")),
    entityType: v.union(
      v.literal("CONTACT"),
      v.literal("ACCOUNT"),
      v.literal("DEAL"),
      v.literal("ACTIVITY")
    ),
    entityId: v.optional(v.string()),
    actionType: v.union(v.literal("CREATE"), v.literal("UPDATE"), v.literal("DELETE")),
    payload: v.any(),
    previousData: v.optional(v.any()),
    status: v.union(
      v.literal("PENDING"),
      v.literal("APPROVED"),
      v.literal("REJECTED"),
      v.literal("EXPIRED"),
      v.literal("CANCELLED")
    ),
    reviewedAt: v.optional(v.number()),
    reviewNote: v.optional(v.string()),
    expiresAt: v.optional(v.number()),
  })
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_requester", ["requesterId"]),
});
```

---

## 5. Migration Phases

### Phase 1: Foundation (Days 1-3)
- [ ] Create Convex project
- [ ] Set up `convex/schema.ts` with all 53 tables
- [ ] Configure Convex Auth (email/password)
- [ ] Create helper utilities (RBAC, soft delete)
- [ ] Set up environment variables

### Phase 2: Core CRM (Days 4-7)
- [ ] Contacts module (10 endpoints)
- [ ] Accounts module (8 endpoints)
- [ ] Deals module (16 endpoints)
- [ ] Deal stages module (6 endpoints)
- [ ] Activities module (7 endpoints)
- [ ] Tasks module (8 endpoints)
- [ ] Tags module (5 endpoints)
- [ ] Dashboard module (4 endpoints)

### Phase 3: Lead Management (Days 8-10)
- [ ] Leads module (15 endpoints)
- [ ] Lead stages module (7 endpoints)
- [ ] Forms module (14 + 2 public endpoints)

### Phase 4: Teams & Users (Days 11-13)
- [ ] Teams module (14 endpoints)
- [ ] Invitations module (3 + 2 public endpoints)
- [ ] Roles module (6 endpoints)
- [ ] Notifications module (6 endpoints)

### Phase 5: Automation (Days 14-16)
- [ ] Email templates module (6 endpoints)
- [ ] Email sequences module (15 endpoints)
- [ ] Team activity module (3 endpoints)
- [ ] Cron jobs (5 scheduled tasks)

### Phase 6: File Storage (Days 17-18)
- [ ] Implement Convex Storage for attachments
- [ ] `generateUploadUrl`, `saveAttachment`, `getUrl`

### Phase 7: Frontend Integration (Days 19-22)
- [ ] Install Convex client in `apps/web`
- [ ] Replace REST API calls with Convex hooks
- [ ] Enable real-time subscriptions

### Phase 8: Data Migration (Days 23-25)
- [ ] Create PostgreSQL → Convex migration script
- [ ] Migrate in dependency order
- [ ] Verify data integrity

### Phase 9: Testing (Days 26-28)
- [ ] Unit tests for all functions
- [ ] Integration tests
- [ ] E2E tests

### Phase 10: Deployment (Days 29-30)
- [ ] Production deployment
- [ ] Cutover
- [ ] Decommission Elysia

---

## 6. Implementation Details

### 6.1 Convex Auth Configuration

```typescript
// convex/auth.config.ts
export default {
  providers: [
    {
      domain: process.env.CONVEX_SITE_URL,
      applicationID: "convex",
    },
  ],
};
```

### 6.2 RBAC Helper

```typescript
// convex/lib/rbac.ts
import { QueryCtx, MutationCtx } from "../_generated/server";
import { Id } from "../_generated/dataModel";

export async function buildWhereClause(
  ctx: QueryCtx | MutationCtx,
  organizationId: Id<"organizations">,
  role: "ADMIN" | "MANAGER" | "REP",
  userId: Id<"users">
) {
  if (role === "ADMIN") {
    return { organizationId };
  }
  
  if (role === "REP") {
    return { organizationId, ownerId: userId };
  }
  
  // MANAGER: own + team
  const teams = await ctx.db
    .query("teams")
    .withIndex("by_manager", (q) => q.eq("managerId", userId))
    .filter((q) => q.eq(q.field("organizationId"), organizationId))
    .collect();
  
  const teamMemberIds = new Set<Id<"users">>();
  teamMemberIds.add(userId);
  
  for (const team of teams) {
    const members = await ctx.db
      .query("users")
      .withIndex("by_organization_team", (q) => 
        q.eq("organizationId", organizationId).eq("teamId", team._id)
      )
      .collect();
    members.forEach((m) => teamMemberIds.add(m._id));
  }
  
  return { organizationId, ownerIds: Array.from(teamMemberIds) };
}
```

### 6.3 Cron Jobs

```typescript
// convex/crons.ts
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Every hour - process task escalations
crons.hourly(
  "process-task-escalations",
  { minuteUTC: 0 },
  internal.jobs.processTaskEscalations
);

// Daily at 8am UTC - send due soon reminders
crons.daily(
  "send-due-soon-reminders",
  { hourUTC: 8, minuteUTC: 0 },
  internal.jobs.sendDueSoonReminders
);

// Every hour - send overdue notifications
crons.hourly(
  "send-overdue-notifications",
  { minuteUTC: 0 },
  internal.jobs.sendOverdueNotifications
);

// Every hour - process time-based trigger rules
crons.hourly(
  "process-trigger-rules",
  { minuteUTC: 0 },
  internal.jobs.processTimedTriggerRules
);

// Every hour - cleanup snoozed tasks
crons.hourly(
  "cleanup-snoozed-tasks",
  { minuteUTC: 0 },
  internal.jobs.cleanupSnoozedTasks
);

export default crons;
```

### 6.4 Email Action (Resend)

```typescript
// convex/actions/email.ts
"use node";
import { action } from "../_generated/server";
import { v } from "convex/values";
import { Resend } from "resend";

export const sendEmail = action({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
  },
  handler: async (ctx, args) => {
    const resend = new Resend(process.env.RESEND_API_KEY);
    
    const result = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "noreply@email.mantaray.digital",
      to: args.to,
      subject: args.subject,
      html: args.html,
    });
    
    return result;
  },
});
```

---

## 7. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Data loss during migration | Full PostgreSQL backup before migration; verify row counts |
| Feature regression | Comprehensive test suite; parallel running during transition |
| Performance degradation | Benchmark critical queries; optimize indexes |
| Real-time subscription overload | Implement query batching; use selective subscriptions |
| Auth token incompatibility | Plan token migration; support both during transition |

---

## 8. Testing Strategy

### 8.1 Unit Tests
- Test each Convex function in isolation
- Mock database operations
- Verify RBAC scoping

### 8.2 Integration Tests
- Test full workflows (create lead → convert to deal)
- Verify real-time updates
- Test auth flows

### 8.3 E2E Tests
- Playwright tests against frontend
- Cover critical user journeys

---

## 9. Rollback Plan

If migration fails:
1. Revert frontend to Elysia API
2. Restore PostgreSQL from backup
3. Document failure reasons
4. Re-plan migration

---

## Appendix A: RBAC Permission Definitions

```typescript
// From apps/api-elysia/src/types/permissions.ts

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
```

---

## Appendix B: Default Data

### Default Deal Stages
```typescript
const DEFAULT_DEAL_STAGES = [
  { name: 'Prospecting', probability: 10, order: 0, color: '#6b7280', isDefault: true },
  { name: 'Qualification', probability: 20, order: 1, color: '#3b82f6', isDefault: false },
  { name: 'Proposal', probability: 50, order: 2, color: '#8b5cf6', isDefault: false },
  { name: 'Negotiation', probability: 75, order: 3, color: '#f59e0b', isDefault: false },
  { name: 'Closed Won', probability: 100, order: 4, color: '#10b981', isDefault: false },
  { name: 'Closed Lost', probability: 0, order: 5, color: '#ef4444', isDefault: false },
];
```

### Default Lead Stages
```typescript
const DEFAULT_LEAD_STAGES = [
  { name: 'New', description: 'Fresh leads that need initial contact', order: 0, color: '#6b7280', isDefault: true, isConvertible: false },
  { name: 'Contacted', description: 'Leads that have been reached out to', order: 1, color: '#3b82f6', isDefault: false, isConvertible: false },
  { name: 'Qualified', description: 'Leads that meet qualification criteria', order: 2, color: '#8b5cf6', isDefault: false, isConvertible: false },
  { name: 'Nurturing', description: 'Leads in nurturing sequences', order: 3, color: '#f59e0b', isDefault: false, isConvertible: false },
  { name: 'Opportunity', description: 'Ready to convert to deal', order: 4, color: '#10b981', isDefault: false, isConvertible: true },
  { name: 'Lost', description: 'Leads that did not convert', order: 5, color: '#ef4444', isDefault: false, isConvertible: false },
];
```

### Default Email Templates
```typescript
const DEFAULT_EMAIL_TEMPLATES = [
  {
    name: 'Welcome Email',
    subject: 'Welcome, {{firstName}}!',
    body: 'Hi {{firstName}},\n\nThank you for your interest...',
    category: 'Welcome',
    isSystem: true,
  },
  {
    name: 'Follow Up',
    subject: 'Checking in regarding {{company}}',
    body: 'Hi {{firstName}},\n\nI wanted to follow up...',
    category: 'Follow-up',
    isSystem: true,
  },
  // ... more templates
];
```

---

## Appendix C: Execution Prompt

Use this prompt to continue the migration in a new session:

```
Continue the SalesRM backend migration from Elysia to Convex.

PROJECT: /Users/aafify/Mantaray/projects/salesrm

Execute Phase 1 - Foundation:
1. Create Convex project in apps/convex
2. Create convex/schema.ts with all 53 tables
3. Set up Convex Auth (email/password)
4. Create RBAC and utility helpers

Key files:
- Migration plan: docs/CONVEX_MIGRATION_PLAN.md
- Current schema: apps/api-elysia/prisma/schema.prisma
- Current routes: apps/api-elysia/src/

CRITICAL REQUIREMENTS:
- 163 endpoints with complete feature parity
- Multi-tenancy (organizationId scoping)
- RBAC (ADMIN/MANAGER/REP with own/team/all scopes)
- Soft deletes on 10 models
- Public endpoints (forms, invitations) via httpActions
- 5 cron jobs for automation
- Real-time subscriptions on all queries
```

---

**Document Version:** 1.0  
**Created:** January 22, 2026  
**Author:** Claude (AI Assistant)  
**Status:** Ready for Execution
