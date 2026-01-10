# NestJS to Elysia Migration Design

**Date:** 2026-01-10
**Status:** Approved

## Overview

Complete migration of the SalesRM API from NestJS (Node.js) to Elysia (Bun) to achieve:
- Better performance (~10x faster)
- Simpler codebase (~60% less boilerplate)
- Faster cold starts (~50ms vs ~2s)
- No Node.js crypto/deployment issues
- Better developer experience

## Constraints

- **Frontend unchanged** - Same API paths, request/response formats, JWT auth
- **Database unchanged** - Continue using Prisma with existing schema
- **Non-intrusive** - New `apps/api-elysia` directory, existing API untouched

## Architecture

### Project Structure

```
apps/api-elysia/
├── src/
│   ├── index.ts              # Entry point
│   ├── db.ts                  # Prisma client
│   ├── auth/
│   │   ├── plugin.ts          # JWT auth middleware
│   │   └── routes.ts          # /auth/* endpoints
│   ├── contacts/
│   │   └── routes.ts
│   ├── deals/
│   │   └── routes.ts
│   ├── accounts/
│   │   └── routes.ts
│   ├── activities/
│   │   └── routes.ts
│   ├── tasks/
│   │   └── routes.ts
│   ├── teams/
│   │   └── routes.ts
│   ├── roles/
│   │   └── routes.ts
│   ├── dashboard/
│   │   └── routes.ts
│   ├── notifications/
│   │   └── routes.ts
│   ├── tags/
│   │   └── routes.ts
│   ├── playbooks/
│   │   └── routes.ts
│   ├── approval-rules/
│   │   └── routes.ts
│   ├── pending-approvals/
│   │   └── routes.ts
│   ├── escalation-policies/
│   │   └── routes.ts
│   ├── trigger-rules/
│   │   └── routes.ts
│   ├── task-templates/
│   │   └── routes.ts
│   ├── team-activity/
│   │   └── routes.ts
│   ├── health/
│   │   └── routes.ts
│   ├── jobs/
│   │   ├── scheduler.ts
│   │   ├── escalations.ts
│   │   ├── reminders.ts
│   │   └── cleanup.ts
│   └── types/
│       └── index.ts
├── prisma -> ../api/prisma    # Symlink to existing
├── package.json
├── tsconfig.json
└── railway.toml
```

### Authentication

JWT-based auth using `@elysiajs/jwt`:
- Same Bearer token format as current API
- Auth plugin derives `user` from token and injects into context
- Protected routes use `.use(authPlugin)`

### Validation

TypeBox schemas (built into Elysia) replace class-validator:
- Runtime validation with type inference
- Defined inline with routes
- Same validation rules, different syntax

### Cron Jobs

`croner` library for scheduling:
- No decorators needed
- Plain async functions
- No crypto.randomUUID issues

### Database

Prisma unchanged:
- Same schema.prisma
- Same migrations
- Symlink prisma folder from existing API

## Modules to Migrate

| Module | Priority | Complexity | Notes |
|--------|----------|------------|-------|
| health | 1 | Low | Simple endpoints |
| auth | 1 | Medium | JWT, login, register, refresh |
| contacts | 2 | Medium | CRUD + import |
| deals | 2 | Medium | CRUD + stages + reasons |
| accounts | 2 | Low | Simple CRUD |
| activities | 2 | Low | Simple CRUD |
| tasks | 2 | Medium | CRUD + templates |
| teams | 2 | Medium | CRUD + members |
| roles | 2 | Medium | CRUD + permissions |
| dashboard | 3 | Medium | Aggregation queries |
| notifications | 3 | Low | CRUD |
| tags | 3 | Low | Simple CRUD |
| playbooks | 3 | Medium | CRUD + steps |
| approval-rules | 3 | Medium | Business logic |
| pending-approvals | 3 | Medium | Business logic |
| escalation-policies | 3 | Medium | Business logic |
| trigger-rules | 3 | Medium | Business logic |
| task-templates | 3 | Low | Simple CRUD |
| team-activity | 3 | Low | Read-only |
| scheduler | 4 | Medium | Cron jobs |
| automation | 4 | High | Complex business logic |

## Deployment

```toml
# railway.toml
[build]
builder = "RAILPACK"

[deploy]
startCommand = "bun run src/index.ts"
healthcheckPath = "/api/v1/health/live"
healthcheckTimeout = 60
healthcheckStartPeriod = 10
```

No build step - Bun runs TypeScript directly.

## Testing Strategy

1. Port each module
2. Compare response shapes with existing API
3. Run existing frontend against new API
4. Verify all endpoints return same data

## Rollback Plan

- Keep `apps/api` untouched
- Switch Railway back to NestJS if issues arise
- No database changes required
