# Elysia Migration Implementation Plan

**Date:** 2026-01-10
**Branch:** `002-elysia-migration`

## Phase 1: Project Setup

### Step 1.1: Initialize Elysia project
- [ ] Create `apps/api-elysia` directory
- [ ] Initialize with `bun init`
- [ ] Install dependencies: `elysia`, `@elysiajs/jwt`, `@elysiajs/cors`, `@elysiajs/swagger`, `@prisma/client`, `croner`
- [ ] Create tsconfig.json
- [ ] Symlink prisma folder: `ln -s ../api/prisma prisma`
- [ ] Create railway.toml

### Step 1.2: Create base infrastructure
- [ ] Create `src/db.ts` - Prisma client singleton
- [ ] Create `src/index.ts` - Basic Elysia app with CORS
- [ ] Create `src/health/routes.ts` - /live and /ready endpoints
- [ ] Test locally with `bun run src/index.ts`

### Step 1.3: Deploy empty shell
- [ ] Push to new branch
- [ ] Create Railway service for api-elysia
- [ ] Verify healthcheck passes
- [ ] Confirm Bun runtime is working

## Phase 2: Authentication

### Step 2.1: Auth plugin
- [ ] Create `src/auth/plugin.ts`
- [ ] Implement JWT verification
- [ ] Derive user from token into context
- [ ] Handle 401 for missing/invalid tokens

### Step 2.2: Auth routes
- [ ] Create `src/auth/routes.ts`
- [ ] POST /auth/login - validate credentials, return JWT
- [ ] POST /auth/register - create org + user, return JWT
- [ ] POST /auth/refresh - refresh token
- [ ] GET /auth/me - return current user

### Step 2.3: Test auth
- [ ] Test login with existing user
- [ ] Verify token format matches frontend expectations
- [ ] Test protected route access

## Phase 3: Core CRUD Modules

### Step 3.1: Contacts
- [ ] Create `src/contacts/routes.ts`
- [ ] GET / - list with pagination, search, filters
- [ ] GET /:id - single contact
- [ ] POST / - create contact
- [ ] PATCH /:id - update contact
- [ ] DELETE /:id - soft delete
- [ ] POST /import - CSV import

### Step 3.2: Accounts
- [ ] Create `src/accounts/routes.ts`
- [ ] CRUD operations
- [ ] Relationship with contacts

### Step 3.3: Deals
- [ ] Create `src/deals/routes.ts`
- [ ] CRUD operations
- [ ] Deal stages endpoints
- [ ] Win/loss reasons endpoints
- [ ] Pipeline aggregations

### Step 3.4: Activities
- [ ] Create `src/activities/routes.ts`
- [ ] CRUD operations
- [ ] Filter by contact/deal/account

### Step 3.5: Tasks
- [ ] Create `src/tasks/routes.ts`
- [ ] CRUD operations
- [ ] Snooze functionality
- [ ] Assignment logic

### Step 3.6: Teams
- [ ] Create `src/teams/routes.ts`
- [ ] CRUD operations
- [ ] Member management
- [ ] Organization settings

## Phase 4: Supporting Modules

### Step 4.1: Roles & Permissions
- [ ] Create `src/roles/routes.ts`
- [ ] CRUD for roles
- [ ] Permission definitions
- [ ] Role assignment

### Step 4.2: Dashboard
- [ ] Create `src/dashboard/routes.ts`
- [ ] Pipeline overview
- [ ] Activity metrics
- [ ] Task summary

### Step 4.3: Notifications
- [ ] Create `src/notifications/routes.ts`
- [ ] CRUD operations
- [ ] Mark as read

### Step 4.4: Tags
- [ ] Create `src/tags/routes.ts`
- [ ] Simple CRUD

## Phase 5: Business Logic Modules

### Step 5.1: Playbooks
- [ ] Create `src/playbooks/routes.ts`
- [ ] CRUD for playbooks
- [ ] Steps management

### Step 5.2: Approval Rules
- [ ] Create `src/approval-rules/routes.ts`
- [ ] CRUD operations
- [ ] Rule evaluation logic

### Step 5.3: Pending Approvals
- [ ] Create `src/pending-approvals/routes.ts`
- [ ] List pending
- [ ] Approve/reject actions

### Step 5.4: Escalation Policies
- [ ] Create `src/escalation-policies/routes.ts`
- [ ] CRUD operations
- [ ] Threshold configuration

### Step 5.5: Trigger Rules
- [ ] Create `src/trigger-rules/routes.ts`
- [ ] CRUD operations
- [ ] Rule conditions

### Step 5.6: Task Templates
- [ ] Create `src/task-templates/routes.ts`
- [ ] CRUD operations

### Step 5.7: Team Activity
- [ ] Create `src/team-activity/routes.ts`
- [ ] Activity feed
- [ ] Member metrics

## Phase 6: Scheduled Jobs

### Step 6.1: Scheduler setup
- [ ] Create `src/jobs/scheduler.ts`
- [ ] Initialize croner jobs

### Step 6.2: Escalation job
- [ ] Create `src/jobs/escalations.ts`
- [ ] Port processTaskEscalations logic

### Step 6.3: Reminder jobs
- [ ] Create `src/jobs/reminders.ts`
- [ ] Port sendDueSoonReminders
- [ ] Port sendOverdueNotifications

### Step 6.4: Cleanup jobs
- [ ] Create `src/jobs/cleanup.ts`
- [ ] Port cleanupSnoozedTasks
- [ ] Port processTimedTriggerRules

## Phase 7: Testing & Validation

### Step 7.1: API comparison
- [ ] Run both APIs locally
- [ ] Compare response shapes for each endpoint
- [ ] Document any differences

### Step 7.2: Frontend integration test
- [ ] Point frontend to new API
- [ ] Test all user flows
- [ ] Fix any compatibility issues

### Step 7.3: Load testing
- [ ] Benchmark key endpoints
- [ ] Compare performance with NestJS

## Phase 8: Deployment & Cutover

### Step 8.1: Production deployment
- [ ] Deploy to Railway production
- [ ] Configure environment variables
- [ ] Verify healthchecks

### Step 8.2: DNS cutover
- [ ] Update API URL in frontend config
- [ ] Monitor for errors
- [ ] Keep NestJS as fallback

### Step 8.3: Cleanup
- [ ] Remove NestJS API after stable period
- [ ] Update documentation
- [ ] Archive old code

---

## File Reference

Reference existing NestJS files while porting:

| Elysia File | NestJS Source |
|-------------|---------------|
| src/auth/routes.ts | src/auth/auth.controller.ts, auth.service.ts |
| src/contacts/routes.ts | src/contacts/contacts.controller.ts, contacts.service.ts |
| src/deals/routes.ts | src/deals/deals.controller.ts, deal-stages.controller.ts, reasons.controller.ts |
| src/accounts/routes.ts | src/accounts/accounts.controller.ts |
| src/activities/routes.ts | src/activities/activities.controller.ts |
| src/tasks/routes.ts | src/tasks/tasks.controller.ts |
| src/teams/routes.ts | src/teams/teams.controller.ts |
| src/roles/routes.ts | src/roles/roles.controller.ts |
| src/dashboard/routes.ts | src/dashboard/dashboard.controller.ts |
| src/notifications/routes.ts | src/notifications/notifications.controller.ts |
| src/tags/routes.ts | src/tags/tags.controller.ts |
| src/playbooks/routes.ts | src/playbooks/playbooks.controller.ts |
| src/approval-rules/routes.ts | src/approval-rules/approval-rules.controller.ts |
| src/pending-approvals/routes.ts | src/pending-approvals/pending-approvals.controller.ts |
| src/escalation-policies/routes.ts | src/escalation-policies/escalation-policies.controller.ts |
| src/trigger-rules/routes.ts | src/trigger-rules/trigger-rules.controller.ts |
| src/task-templates/routes.ts | src/task-templates/task-templates.controller.ts |
| src/team-activity/routes.ts | src/team-activity/team-activity.controller.ts |
| src/jobs/scheduler.ts | src/scheduler/scheduler.service.ts |
