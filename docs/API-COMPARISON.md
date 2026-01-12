# API Comparison: NestJS (Old) vs Elysia (New)

This document provides a comprehensive comparison between the old NestJS API and the new Elysia API implementation.

## Summary

| Metric | NestJS API | Elysia API | Status |
|--------|-----------|------------|--------|
| **Total Endpoints** | 112 | 85+ | Partial Migration |
| **Framework** | NestJS | Elysia (Bun) | - |
| **Runtime** | Node.js | Bun | - |
| **Deployment** | Traditional | Vercel Serverless | - |
| **Auth** | JWT (Passport) | JWT (jose) | Equivalent |

---

## Endpoint Comparison by Module

### 1. Authentication (`/auth`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `POST /auth/register` | ✅ | ✅ | |
| `POST /auth/login` | ✅ | ✅ | |
| `POST /auth/refresh` | ✅ | ✅ | |
| `GET /auth/me` | ❌ | ✅ | Elysia added this endpoint |

**Status: ✅ Complete**

---

### 2. Contacts (`/contacts`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /contacts` | ✅ | ✅ | Pagination, filtering, search |
| `GET /contacts/:id` | ✅ | ✅ | |
| `POST /contacts` | ✅ | ✅ | |
| `PATCH /contacts/:id` | ✅ | ✅ | |
| `DELETE /contacts/:id` | ✅ | ✅ | |
| `POST /contacts/bulk/delete` | ✅ | ✅ | |
| `POST /contacts/bulk/tags` | ✅ | ✅ | |
| `POST /contacts/bulk/owner` | ✅ | ✅ | |
| `POST /contacts/import` | ✅ | ❌ | **Missing in Elysia** |

**Status: ⚠️ Missing import endpoint**

---

### 3. Accounts (`/accounts`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /accounts` | ✅ | ✅ | Pagination, filtering, search |
| `GET /accounts/:id` | ✅ | ✅ | |
| `POST /accounts` | ✅ | ✅ | |
| `PATCH /accounts/:id` | ✅ | ✅ | |
| `DELETE /accounts/:id` | ✅ | ✅ | |
| `POST /accounts/bulk/delete` | ✅ | ✅ | |
| `POST /accounts/bulk/tags` | ✅ | ✅ | |
| `POST /accounts/bulk/owner` | ✅ | ✅ | |

**Status: ✅ Complete**

---

### 4. Deals (`/deals`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /deals` | ✅ | ✅ | Added `closed=true` param |
| `GET /deals/pipeline` | ✅ | ✅ | |
| `GET /deals/won-reasons` | ✅ | ✅ | |
| `GET /deals/lost-reasons` | ✅ | ✅ | |
| `GET /deals/:id` | ✅ | ✅ | |
| `POST /deals` | ✅ | ✅ | Uses stage probability as default |
| `PATCH /deals/:id` | ✅ | ✅ | |
| `PATCH /deals/:id/move` | ✅ | ✅ | |
| `POST /deals/:id/close` | ✅ | ✅ | |
| `POST /deals/:id/reopen` | ✅ | ✅ | |
| `DELETE /deals/:id` | ✅ | ✅ | |
| `POST /deals/won-reasons` | ✅ | ✅ | |
| `PATCH /deals/won-reasons/:id` | ✅ | ✅ | |
| `DELETE /deals/won-reasons/:id` | ✅ | ✅ | |
| `POST /deals/lost-reasons` | ✅ | ✅ | |
| `PATCH /deals/lost-reasons/:id` | ✅ | ✅ | |
| `DELETE /deals/lost-reasons/:id` | ✅ | ✅ | |

**Status: ✅ Complete**

---

### 5. Deal Stages (`/deal-stages`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /deal-stages` | ✅ | ✅ | Returns `{ data: [...] }` |
| `GET /deal-stages/:id` | ✅ | ✅ | |
| `POST /deal-stages` | ✅ | ✅ | Auto-calculates order |
| `PATCH /deal-stages/:id` | ✅ | ✅ | **Recently added** |
| `DELETE /deal-stages/:id` | ✅ | ✅ | **Recently added** |
| `PATCH /deal-stages/:id/default` | ✅ | ✅ | **Recently added** |
| `POST /deal-stages/reorder` | ✅ | ✅ | **Recently added** |

**Status: ✅ Complete**

---

### 6. Activities (`/activities`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /activities` | ✅ | ✅ | |
| `GET /activities/deal/:dealId` | ✅ | ✅ | |
| `GET /activities/:id` | ✅ | ✅ | |
| `POST /activities` | ✅ | ✅ | |
| `PATCH /activities/:id` | ✅ | ✅ | |
| `DELETE /activities/:id` | ✅ | ✅ | |
| `GET /activities/team` | ❌ | ✅ | Elysia added team activities |

**Status: ✅ Complete (enhanced)**

---

### 7. Tasks (`/tasks`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /tasks` | ✅ | ✅ | |
| `GET /tasks/my` | ✅ | ✅ | User's assigned tasks |
| `GET /tasks/:id` | ✅ | ✅ | |
| `POST /tasks` | ✅ | ✅ | |
| `PATCH /tasks/:id` | ✅ | ✅ | |
| `DELETE /tasks/:id` | ✅ | ✅ | |
| `POST /tasks/:id/complete` | ✅ | ✅ | |
| `POST /tasks/:id/snooze` | ✅ | ✅ | |

**Status: ✅ Complete**

---

### 8. Tags (`/tags`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /tags` | ✅ | ✅ | |
| `GET /tags/:id` | ✅ | ❌ | **Missing in Elysia** |
| `POST /tags` | ✅ | ❌ | **Missing in Elysia** |
| `PATCH /tags/:id` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /tags/:id` | ✅ | ❌ | **Missing in Elysia** |

**Status: ❌ Only GET implemented**

---

### 9. Dashboard (`/dashboard`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /dashboard/stats` | ✅ | ✅ | Enhanced with more metrics |

**Status: ✅ Complete**

---

### 10. Notifications (`/notifications`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /notifications` | ✅ | ✅ | |
| `GET /notifications/count` | ✅ | ❌ | **Missing in Elysia** |
| `PATCH /notifications/:id/read` | ✅ | ❌ | **Missing in Elysia** |
| `POST /notifications/read-all` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /notifications/:id` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /notifications` | ✅ | ❌ | **Missing in Elysia** |

**Status: ❌ Only list implemented**

---

### 11. Teams & Organization (`/teams`, `/organization`, `/users`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /organization` | ✅ | ❌ | **Missing in Elysia** |
| `PATCH /organization` | ✅ | ❌ | **Missing in Elysia** |
| `GET /teams` | ✅ | ✅ | |
| `GET /teams/:id` | ✅ | ❌ | **Missing in Elysia** |
| `POST /teams` | ✅ | ❌ | **Missing in Elysia** |
| `PATCH /teams/:id` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /teams/:id` | ✅ | ❌ | **Missing in Elysia** |
| `POST /teams/:id/members` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /teams/:id/members/:userId` | ✅ | ❌ | **Missing in Elysia** |
| `GET /users` | ✅ | ❌ | **Missing in Elysia** |
| `POST /users` | ✅ | ❌ | **Missing in Elysia** |
| `PATCH /users/:id/role` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /users/:id` | ✅ | ❌ | **Missing in Elysia** |

**Status: ❌ Only team list implemented**

---

### 12. Invitations (`/invitations`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /invitations` | ✅ | ❌ | **Missing in Elysia** |
| `POST /invitations` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /invitations/:id` | ✅ | ❌ | **Missing in Elysia** |
| `GET /invitations/:token` (public) | ✅ | ✅ | |
| `POST /invitations/:token/accept` (public) | ✅ | ✅ | |

**Status: ⚠️ Only public endpoints implemented**

---

### 13. Roles (`/roles`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /roles` | ✅ | ✅ | |
| `GET /roles/permissions` | ✅ | ✅ | |
| `GET /roles/:id` | ✅ | ❌ | **Missing in Elysia** |
| `POST /roles` | ✅ | ❌ | **Missing in Elysia** |
| `PATCH /roles/:id` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /roles/:id` | ✅ | ❌ | **Missing in Elysia** |

**Status: ⚠️ Only list endpoints implemented**

---

### 14. Playbooks (`/playbooks`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /playbooks` | ✅ | ✅ | |
| `GET /playbooks/:id` | ✅ | ✅ | |
| `POST /playbooks` | ✅ | ✅ | |
| `PATCH /playbooks/:id` | ✅ | ✅ | |
| `DELETE /playbooks/:id` | ✅ | ✅ | |
| `POST /playbooks/:id/clone` | ✅ | ❌ | **Missing in Elysia** |
| `POST /playbooks/:id/stages` | ✅ | ✅ | |
| `PATCH /playbooks/stages/:id` | ✅ | ✅ | |
| `DELETE /playbooks/stages/:id` | ✅ | ✅ | |
| `POST /playbooks/stages/:id/steps` | ✅ | ✅ | |
| `PATCH /playbooks/steps/:id` | ✅ | ✅ | |
| `DELETE /playbooks/steps/:id` | ✅ | ✅ | |
| `POST /playbooks/steps/:id/reorder` | ✅ | ✅ | |

**Status: ⚠️ Missing clone endpoint**

---

### 15. Approval Rules (`/approval-rules`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /approval-rules` | ✅ | ✅ | |
| `GET /approval-rules/:id` | ✅ | ✅ | |
| `POST /approval-rules` | ✅ | ✅ | |
| `PATCH /approval-rules/:id` | ✅ | ✅ | |
| `DELETE /approval-rules/:id` | ✅ | ✅ | |

**Status: ✅ Complete**

---

### 16. Pending Approvals (`/pending-approvals`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /pending-approvals` | ✅ | ✅ | |
| `GET /pending-approvals/count` | ✅ | ✅ | |
| `GET /pending-approvals/:id` | ✅ | ✅ | |
| `POST /pending-approvals/:id/approve` | ✅ | ✅ | |
| `POST /pending-approvals/:id/reject` | ✅ | ✅ | |
| `DELETE /pending-approvals/:id` | ✅ | ✅ | |

**Status: ✅ Complete**

---

### 17. Escalation Policies (`/escalation-policies`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /escalation-policies` | ✅ | ✅ | |
| `GET /escalation-policies/default` | ✅ | ❌ | **Missing in Elysia** |
| `GET /escalation-policies/:id` | ✅ | ✅ | |
| `POST /escalation-policies` | ✅ | ✅ | |
| `PATCH /escalation-policies/:id` | ✅ | ✅ | |
| `DELETE /escalation-policies/:id` | ✅ | ✅ | |
| `PATCH /escalation-policies/:id/set-default` | ✅ | ❌ | **Missing in Elysia** |
| `POST /escalation-policies/:id/clone` | ✅ | ❌ | **Missing in Elysia** |

**Status: ⚠️ Missing default/clone endpoints**

---

### 18. Trigger Rules (`/trigger-rules`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /trigger-rules` | ✅ | ✅ | |
| `GET /trigger-rules/enabled` | ✅ | ✅ | |
| `GET /trigger-rules/:id` | ✅ | ✅ | |
| `POST /trigger-rules` | ✅ | ✅ | |
| `PATCH /trigger-rules/:id` | ✅ | ✅ | |
| `DELETE /trigger-rules/:id` | ✅ | ✅ | |
| `PATCH /trigger-rules/:id/toggle` | ✅ | ✅ | |
| `POST /trigger-rules/:id/clone` | ✅ | ✅ | |

**Status: ✅ Complete**

---

### 19. Task Templates (`/task-templates`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /task-templates` | ✅ | ✅ | |
| `GET /task-templates/:id` | ✅ | ❌ | **Missing in Elysia** |
| `POST /task-templates` | ✅ | ✅ | |
| `PATCH /task-templates/:id` | ✅ | ❌ | **Missing in Elysia** |
| `DELETE /task-templates/:id` | ✅ | ❌ | **Missing in Elysia** |

**Status: ⚠️ Only list/create implemented**

---

### 20. Team Activity (`/team-activity`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /team-activity` | ✅ | ❌ | **Missing in Elysia** |
| `GET /team-activity/summary` | ✅ | ❌ | **Missing in Elysia** |
| `GET /team-activity/members` | ✅ | ❌ | **Missing in Elysia** |

**Status: ❌ Not implemented**

---

### 21. Reasons (Separate Controller) (`/reasons`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /reasons/won` | ✅ | N/A | Merged into `/deals/won-reasons` |
| `POST /reasons/won` | ✅ | N/A | Merged into `/deals/won-reasons` |
| `PATCH /reasons/won/:id` | ✅ | N/A | Merged into `/deals/won-reasons/:id` |
| `DELETE /reasons/won/:id` | ✅ | N/A | Merged into `/deals/won-reasons/:id` |
| `GET /reasons/lost` | ✅ | N/A | Merged into `/deals/lost-reasons` |
| `POST /reasons/lost` | ✅ | N/A | Merged into `/deals/lost-reasons` |
| `PATCH /reasons/lost/:id` | ✅ | N/A | Merged into `/deals/lost-reasons/:id` |
| `DELETE /reasons/lost/:id` | ✅ | N/A | Merged into `/deals/lost-reasons/:id` |

**Status: ✅ Merged into deals routes (better structure)**

---

### 22. Lead Sources (`/lead-sources`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /lead-sources` | ❌ | ✅ | **New in Elysia** |
| `POST /lead-sources` | ❌ | ✅ | **New in Elysia** |

**Status: ✅ New feature in Elysia**

---

### 23. Health (`/health`)

| Endpoint | NestJS | Elysia | Notes |
|----------|--------|--------|-------|
| `GET /health` | ✅ | ✅ | |
| `GET /health/live` | ✅ | ✅ | |
| `GET /health/ready` | ✅ | ✅ | |
| `POST /health/echo` | ❌ | ✅ | Debug endpoint |

**Status: ✅ Complete**

---

## Gap Analysis Summary

### Fully Implemented (✅)
- Auth
- Contacts (except import)
- Accounts
- Deals & Deal Reasons
- Deal Stages
- Activities
- Tasks
- Dashboard
- Approval Rules
- Pending Approvals
- Trigger Rules
- Health

### Partially Implemented (⚠️)
- Tags (only GET)
- Notifications (only GET list)
- Teams (only GET list)
- Invitations (only public endpoints)
- Roles (only list endpoints)
- Playbooks (missing clone)
- Escalation Policies (missing default/clone)
- Task Templates (missing CRUD except list/create)

### Not Implemented (❌)
- Team Activity module
- Organization management
- User management (CRUD)
- Full invitation management
- Contact import

---

## Priority Migration List

### High Priority (Core Functionality)
1. **Tags CRUD** - Used across contacts, accounts, deals
2. **Notifications management** - Mark read, delete
3. **User management** - Create, update role, delete users
4. **Team management** - CRUD, member management

### Medium Priority (Admin Features)
5. **Organization settings** - Get/update org details
6. **Invitation management** - List, create, revoke
7. **Task Templates CRUD** - Full management
8. **Roles CRUD** - Full role management

### Lower Priority (Advanced Features)
9. **Contact import** - CSV/file import
10. **Team Activity** - Activity tracking/analytics
11. **Playbook clone** - Clone functionality
12. **Escalation policy default/clone**

---

## Response Format Standardization

### Agreed Format for List Endpoints
```json
{
  "data": [...],
  "meta": {
    "total": number,
    "page": number,
    "limit": number,
    "totalPages": number
  }
}
```

### Agreed Format for Single Resource
```json
{
  "id": "...",
  "field1": "...",
  ...
}
```

### Agreed Format for Mutations
```json
// Success
{ "message": "Resource created/updated/deleted successfully", ...resourceData }

// Error
{ "error": "Error message" }
```

---

## Authentication Comparison

| Feature | NestJS | Elysia |
|---------|--------|--------|
| JWT Strategy | Passport JWT | jose library |
| Guard Pattern | @UseGuards(JwtAuthGuard) | authPlugin middleware |
| Role Decorator | @Roles('ADMIN') | Manual check in handler |
| User Context | @CurrentUser() decorator | ctx.user from plugin |
| Token Location | Authorization Bearer | Authorization Bearer |

---

## Key Differences

1. **Route Structure**: Elysia merged `/reasons/*` into `/deals/*-reasons` (cleaner)
2. **New Features**: Elysia added `/lead-sources` and `/auth/me`
3. **Response Format**: Elysia standardized to `{ data: [...] }` for lists
4. **Error Handling**: Elysia uses consistent `{ error: "message" }` format
5. **Pagination**: Both use same meta structure
6. **Role Filtering**: Both filter by user role (REP sees own data, MANAGER sees team)

---

*Document generated: January 2025*
*Last updated: After deal-stages PATCH/DELETE implementation*
