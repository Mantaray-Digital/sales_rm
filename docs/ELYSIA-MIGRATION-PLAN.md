# Elysia API Migration Plan

Complete implementation plan for missing endpoints with test coverage.

## Overview

**Total Missing Endpoints: 52**
**Estimated Implementation Phases: 6**

---

## Phase 1: Core Entity CRUD (High Priority)

### 1.1 Tags Module (4 endpoints)

**Current State:** Only `GET /tags` implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/tags/:id` | GET | All | Get single tag |
| `/tags` | POST | All | Create tag |
| `/tags/:id` | PATCH | All | Update tag |
| `/tags/:id` | DELETE | All | Delete tag |

**Request/Response Schemas:**

```typescript
// POST /tags
interface CreateTagDto {
  name: string;       // required, min 1 char
  color?: string;     // optional, default '#6b7280'
}

// PATCH /tags/:id
interface UpdateTagDto {
  name?: string;
  color?: string;
}

// Response
interface Tag {
  id: string;
  name: string;
  color: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
}
```

**Test Cases:**
- TAG-001: Create tag with valid data
- TAG-002: Create tag with duplicate name (should fail)
- TAG-003: Get tag by ID
- TAG-004: Get non-existent tag (404)
- TAG-005: Update tag name
- TAG-006: Update tag color
- TAG-007: Delete tag
- TAG-008: Delete tag with associated contacts (verify cascade behavior)

---

### 1.2 Notifications Module (5 endpoints)

**Current State:** Only `GET /notifications` implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/notifications/count` | GET | All | Get unread count |
| `/notifications/:id/read` | PATCH | All | Mark as read |
| `/notifications/read-all` | POST | All | Mark all as read |
| `/notifications/:id` | DELETE | All | Delete notification |
| `/notifications` | DELETE | All | Delete all notifications |

**Request/Response Schemas:**

```typescript
// GET /notifications/count
interface CountResponse {
  count: number;
}

// PATCH /notifications/:id/read
// Response: updated notification object

// POST /notifications/read-all
interface ReadAllResponse {
  count: number;  // number of notifications marked as read
}
```

**Test Cases:**
- NOTIF-001: Get unread count
- NOTIF-002: Mark single notification as read
- NOTIF-003: Mark all as read
- NOTIF-004: Delete single notification
- NOTIF-005: Delete all notifications
- NOTIF-006: Can only access own notifications

---

### 1.3 Activities Module (5 endpoints)

**Current State:** Only `GET /activities` implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/activities/deal/:dealId` | GET | All | Get activities for deal |
| `/activities/:id` | GET | All | Get single activity |
| `/activities` | POST | All | Create activity |
| `/activities/:id` | PATCH | All | Update activity |
| `/activities/:id` | DELETE | All | Delete activity |

**Request/Response Schemas:**

```typescript
// POST /activities
interface CreateActivityDto {
  type: 'NOTE' | 'CALL' | 'EMAIL' | 'MEETING' | 'TASK_COMPLETED' | 'STAGE_CHANGE' | 'STATUS_CHANGE';
  title: string;
  description?: string;
  dealId?: string;
  contactId?: string;
  accountId?: string;
  metadata?: Record<string, any>;
}

// PATCH /activities/:id
interface UpdateActivityDto {
  title?: string;
  description?: string;
  metadata?: Record<string, any>;
}
```

**Test Cases:**
- ACT-001: Create activity with deal association
- ACT-002: Create activity with contact association
- ACT-003: Get activities for deal
- ACT-004: Update activity
- ACT-005: Delete activity
- ACT-006: REP can only see own activities

---

### 1.4 Tasks Module (6 endpoints)

**Current State:** Only `GET /tasks` implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/tasks/my` | GET | All | Get user's assigned tasks |
| `/tasks/:id` | GET | All | Get single task |
| `/tasks` | POST | All | Create task |
| `/tasks/:id` | PATCH | All | Update task |
| `/tasks/:id` | DELETE | All | Delete task |
| `/tasks/:id/complete` | POST | All | Mark task complete |
| `/tasks/:id/snooze` | POST | All | Snooze task |

**Request/Response Schemas:**

```typescript
// POST /tasks
interface CreateTaskDto {
  title: string;
  description?: string;
  dueDate?: Date;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assigneeId?: string;
  dealId?: string;
  contactId?: string;
  accountId?: string;
}

// POST /tasks/:id/snooze
interface SnoozeTaskDto {
  until: Date;
}
```

**Test Cases:**
- TASK-001: Create task
- TASK-002: Get my tasks
- TASK-003: Update task
- TASK-004: Complete task
- TASK-005: Snooze task
- TASK-006: Delete task

---

## Phase 2: Organization & Team Management

### 2.1 Organization Management (2 endpoints)

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/organization` | GET | All | Get org details |
| `/organization` | PATCH | ADMIN | Update org settings |

**Request/Response Schemas:**

```typescript
// PATCH /organization
interface UpdateOrganizationDto {
  name?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  logoUrl?: string;
}

// Response
interface Organization {
  id: string;
  name: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  logoUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

**Test Cases:**
- ORG-001: Get organization details
- ORG-002: Update organization (ADMIN)
- ORG-003: Non-admin cannot update org (403)

---

### 2.2 Team Management (6 endpoints)

**Current State:** Only `GET /teams` implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/teams/:id` | GET | All | Get team details |
| `/teams` | POST | ADMIN | Create team |
| `/teams/:id` | PATCH | ADMIN, MANAGER | Update team |
| `/teams/:id` | DELETE | ADMIN | Delete team |
| `/teams/:id/members` | POST | ADMIN, MANAGER | Add member |
| `/teams/:id/members/:userId` | DELETE | ADMIN, MANAGER | Remove member |

**Request/Response Schemas:**

```typescript
// POST /teams
interface CreateTeamDto {
  name: string;
  managerId: string;
}

// PATCH /teams/:id
interface UpdateTeamDto {
  name?: string;
  managerId?: string;
}

// POST /teams/:id/members
interface AddMemberDto {
  userId: string;
}
```

**Test Cases:**
- TEAM-001: Create team (ADMIN)
- TEAM-002: Get team by ID
- TEAM-003: Update team
- TEAM-004: Delete team
- TEAM-005: Add member to team
- TEAM-006: Remove member from team
- TEAM-007: Non-admin cannot create team (403)
- TEAM-008: Manager can only update own team

---

### 2.3 User Management (4 endpoints)

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/users` | GET | ADMIN, MANAGER | List all users |
| `/users` | POST | ADMIN | Create user |
| `/users/:id/role` | PATCH | ADMIN | Update user role |
| `/users/:id` | DELETE | ADMIN | Delete user |

**Request/Response Schemas:**

```typescript
// POST /users
interface CreateUserDto {
  email: string;
  name: string;
  password: string;      // min 8 chars
  customRoleId?: string;
  teamId?: string;
}

// PATCH /users/:id/role
interface UpdateRoleDto {
  customRoleId: string;
}
```

**Test Cases:**
- USER-001: List users (ADMIN/MANAGER)
- USER-002: Create user (ADMIN)
- USER-003: Update user role
- USER-004: Delete user
- USER-005: Cannot delete self
- USER-006: REP cannot access users endpoint

---

### 2.4 Invitation Management (3 endpoints)

**Current State:** Only public invitation endpoints implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/invitations` | GET | ADMIN, MANAGER | List invitations |
| `/invitations` | POST | ADMIN, MANAGER | Create invitation |
| `/invitations/:id` | DELETE | ADMIN, MANAGER | Revoke invitation |

**Request/Response Schemas:**

```typescript
// POST /invitations
interface InviteUserDto {
  email: string;
  customRoleId?: string;
  teamId?: string;
}
```

**Test Cases:**
- INV-001: List pending invitations
- INV-002: Create invitation
- INV-003: Revoke invitation
- INV-004: Cannot invite existing user email

---

## Phase 3: Roles & Permissions

### 3.1 Roles CRUD (3 endpoints)

**Current State:** Only `GET /roles` and `GET /roles/permissions` implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/roles/:id` | GET | All | Get role by ID |
| `/roles` | POST | ADMIN | Create role |
| `/roles/:id` | PATCH | ADMIN | Update role |
| `/roles/:id` | DELETE | ADMIN | Delete role |

**Request/Response Schemas:**

```typescript
// POST /roles
interface CreateRoleDto {
  name: string;
  description?: string;
  permissions: string[];  // array of permission keys
}

// PATCH /roles/:id
interface UpdateRoleDto {
  name?: string;
  description?: string;
  permissions?: string[];
}
```

**Test Cases:**
- ROLE-001: Get role by ID
- ROLE-002: Create custom role
- ROLE-003: Update role permissions
- ROLE-004: Delete role
- ROLE-005: Cannot delete role with assigned users

---

## Phase 4: Advanced Features

### 4.1 Task Templates CRUD (3 endpoints)

**Current State:** Only `GET /task-templates` and `POST /task-templates` implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/task-templates/:id` | GET | All | Get template |
| `/task-templates/:id` | PATCH | ADMIN, MANAGER | Update template |
| `/task-templates/:id` | DELETE | ADMIN, MANAGER | Delete template |

**Request/Response Schemas:**

```typescript
// PATCH /task-templates/:id
interface UpdateTaskTemplateDto {
  title?: string;
  description?: string;
  defaultPriority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  defaultDuration?: number;  // in days
}
```

**Test Cases:**
- TMPL-001: Get template by ID
- TMPL-002: Update template
- TMPL-003: Delete template

---

### 4.2 Team Activity Analytics (3 endpoints)

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/team-activity` | GET | ADMIN, MANAGER | Get activity log |
| `/team-activity/summary` | GET | ADMIN, MANAGER | Get summary stats |
| `/team-activity/members` | GET | ADMIN, MANAGER | Get team members |

**Request/Response Schemas:**

```typescript
// GET /team-activity query params
interface TeamActivityQuery {
  page?: number;
  limit?: number;
  userId?: string;
  entityType?: string;  // 'DEAL' | 'CONTACT' | 'ACCOUNT' | etc.
  action?: string;      // 'CREATE' | 'UPDATE' | 'DELETE'
  dateFrom?: string;
  dateTo?: string;
}

// GET /team-activity/summary query params
interface SummaryQuery {
  period: 'day' | 'week' | 'month';
}
```

**Test Cases:**
- TACT-001: Get team activity with filters
- TACT-002: Get activity summary by period
- TACT-003: Get team members list

---

### 4.3 Deal Reasons CRUD (6 endpoints)

**Current State:** Only `GET /deals/won-reasons` and `GET /deals/lost-reasons` implemented

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/deals/won-reasons` | POST | ADMIN | Create won reason |
| `/deals/won-reasons/:id` | PATCH | ADMIN | Update won reason |
| `/deals/won-reasons/:id` | DELETE | ADMIN | Delete won reason |
| `/deals/lost-reasons` | POST | ADMIN | Create lost reason |
| `/deals/lost-reasons/:id` | PATCH | ADMIN | Update lost reason |
| `/deals/lost-reasons/:id` | DELETE | ADMIN | Delete lost reason |

**Request/Response Schemas:**

```typescript
// POST /deals/won-reasons or /deals/lost-reasons
interface CreateReasonDto {
  name: string;
  description?: string;
}
```

**Test Cases:**
- REASON-001: Create won reason
- REASON-002: Update won reason
- REASON-003: Delete won reason
- REASON-004: Create lost reason
- REASON-005: Update lost reason
- REASON-006: Delete lost reason

---

### 4.4 Escalation Policy Extras (3 endpoints)

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/escalation-policies/default` | GET | All | Get default policy |
| `/escalation-policies/:id/set-default` | PATCH | ADMIN, MANAGER | Set as default |
| `/escalation-policies/:id/clone` | POST | ADMIN, MANAGER | Clone policy |

**Test Cases:**
- ESC-001: Get default escalation policy
- ESC-002: Set policy as default
- ESC-003: Clone policy

---

### 4.5 Playbook Clone (1 endpoint)

| Endpoint | Method | Role | Description |
|----------|--------|------|-------------|
| `/playbooks/:id/clone` | POST | ADMIN, MANAGER | Clone playbook |

**Request Schema:**

```typescript
// POST /playbooks/:id/clone
interface ClonePlaybookDto {
  name: string;  // new playbook name
}
```

**Test Cases:**
- PLAY-001: Clone playbook with new name
- PLAY-002: Clone includes all stages and steps

---

## Phase 5: Test Infrastructure Setup

### 5.1 Test Configuration

Create test infrastructure using Bun's built-in test runner:

```typescript
// apps/api-elysia/tests/setup.ts
import { beforeAll, afterAll, beforeEach } from 'bun:test';
import { db } from '../src/db';

export const testUser = {
  email: 'test@example.com',
  password: 'TestPassword123!',
  name: 'Test User',
};

export let authToken: string;
export let testOrgId: string;
export let testUserId: string;

beforeAll(async () => {
  // Setup test database
  // Create test user and organization
  // Get auth token
});

afterAll(async () => {
  // Cleanup test data
  await db.$disconnect();
});
```

### 5.2 Test File Structure

```
apps/api-elysia/
├── tests/
│   ├── setup.ts           # Test configuration
│   ├── helpers.ts         # Test utilities
│   ├── auth.test.ts
│   ├── tags.test.ts
│   ├── notifications.test.ts
│   ├── activities.test.ts
│   ├── tasks.test.ts
│   ├── organization.test.ts
│   ├── teams.test.ts
│   ├── users.test.ts
│   ├── invitations.test.ts
│   ├── roles.test.ts
│   ├── task-templates.test.ts
│   ├── team-activity.test.ts
│   ├── deal-reasons.test.ts
│   ├── escalation-policies.test.ts
│   └── playbooks.test.ts
```

### 5.3 Test Helper Functions

```typescript
// apps/api-elysia/tests/helpers.ts
import { app } from '../api/index';

export async function makeRequest(
  method: string,
  path: string,
  body?: any,
  token?: string
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await app.handle(
    new Request(`http://localhost/api/v1${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  );

  return {
    status: response.status,
    data: await response.json(),
  };
}

export async function createTestUser(role: 'ADMIN' | 'MANAGER' | 'REP') {
  // Create user with specified role
}

export async function getAuthToken(email: string, password: string) {
  // Login and return token
}
```

---

## Phase 6: Implementation Order

### Week 1: Core CRUD
1. Tags CRUD + tests
2. Notifications management + tests
3. Activities CRUD + tests
4. Tasks CRUD + tests

### Week 2: Team Management
5. Organization endpoints + tests
6. Teams CRUD + member management + tests
7. Users CRUD + tests
8. Invitations management + tests

### Week 3: Roles & Advanced
9. Roles CRUD + tests
10. Task Templates CRUD + tests
11. Team Activity endpoints + tests

### Week 4: Finishing
12. Deal Reasons CRUD + tests
13. Escalation Policy extras + tests
14. Playbook clone + tests
15. Integration testing
16. E2E test updates

---

## Endpoint Summary Table

| Module | Existing | Missing | Total |
|--------|----------|---------|-------|
| Tags | 1 | 4 | 5 |
| Notifications | 1 | 5 | 6 |
| Activities | 1 | 5 | 6 |
| Tasks | 1 | 6 | 7 |
| Organization | 0 | 2 | 2 |
| Teams | 1 | 6 | 7 |
| Users | 0 | 4 | 4 |
| Invitations | 2 (public) | 3 | 5 |
| Roles | 2 | 3 | 5 |
| Task Templates | 2 | 3 | 5 |
| Team Activity | 0 | 3 | 3 |
| Deal Reasons | 2 | 6 | 8 |
| Escalation Policies | 5 | 3 | 8 |
| Playbooks | 11 | 1 | 12 |
| **TOTAL** | **29** | **52** | **81** |

---

## Test Coverage Goals

- **Unit Tests:** 100% of new endpoints
- **Integration Tests:** All CRUD operations with role-based access
- **E2E Tests:** Critical user flows (existing Playwright tests)

### Test Metrics Target
- Line coverage: > 80%
- Branch coverage: > 70%
- All endpoints have at least 3 test cases:
  1. Success case
  2. Authentication failure (401)
  3. Authorization failure (403) where applicable

---

## Risk Mitigation

1. **Database Schema Changes:** None required - all models exist
2. **Breaking Changes:** None - only adding new endpoints
3. **Performance:** Test with realistic data volumes
4. **Security:** Verify role-based access on all new endpoints

---

## Success Criteria

- [ ] All 52 missing endpoints implemented
- [ ] All endpoints have test coverage
- [ ] All tests passing
- [ ] No regression in existing functionality
- [ ] API documentation updated (Swagger)
- [ ] Frontend integration verified

---

*Document created: January 2025*
*Target completion: 4 weeks*
