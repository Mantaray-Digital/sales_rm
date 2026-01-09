# Tasks: Application Performance Optimization

**Input**: Design documents from `/specs/001-performance-optimization/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: No explicit test requirements in spec. Tests are NOT included.

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- File paths are relative to repository root

## Path Conventions

- **API**: `apps/api/src/` (NestJS backend)
- **Web**: `apps/web/src/` (Next.js frontend)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Backend infrastructure that enables all performance optimizations

- [ ] T001 [P] Create health module directory at `apps/api/src/health/`
- [ ] T002 [P] Create health controller at `apps/api/src/health/health.controller.ts` with GET /health endpoint
- [ ] T003 [P] Create health module at `apps/api/src/health/health.module.ts`
- [ ] T004 Register HealthModule in `apps/api/src/app.module.ts`
- [ ] T005 Create common interceptors directory at `apps/api/src/common/interceptors/`
- [ ] T006 [P] Create cache-control interceptor at `apps/api/src/common/interceptors/cache-control.interceptor.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core UI components and configuration that ALL user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T007 Create skeleton component at `apps/web/src/components/ui/Skeleton.tsx` with variants (Text, Card, Table, Avatar)
- [ ] T008 [P] Create SWR provider wrapper at `apps/web/src/providers/SWRProvider.tsx` with global config
- [ ] T009 Register SWRProvider in `apps/web/src/app/layout.tsx` or root layout
- [ ] T010 [P] Create hooks directory at `apps/web/src/hooks/` if not exists
- [ ] T011 Configure Neon connection pooler URL in Railway DATABASE_URL environment variable

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Fast Initial Page Load (Priority: P1) 🎯 MVP

**Goal**: Users see meaningful dashboard content within 2 seconds, even after cold starts

**Independent Test**: Measure time from URL entry to interactive dashboard. Target: <2 seconds

### Implementation for User Story 1

- [ ] T012 [US1] Create dashboard loading skeleton at `apps/web/src/app/(app)/dashboard/loading.tsx`
- [ ] T013 [US1] Create DashboardSkeleton component at `apps/web/src/components/sections/dashboard/DashboardSkeleton.tsx`
- [ ] T014 [P] [US1] Create useDashboard SWR hook at `apps/web/src/hooks/useDashboard.ts`
- [ ] T015 [US1] Update dashboard page to use SWR hook at `apps/web/src/app/(app)/dashboard/page.tsx`
- [ ] T016 [US1] Add db connection warming to health check at `apps/api/src/health/health.controller.ts`
- [ ] T017 [US1] Configure external ping service (UptimeRobot/cron-job.org) for /api/v1/health every 5 minutes

**Checkpoint**: Dashboard loads within 2 seconds with proper loading states

---

## Phase 4: User Story 2 - Responsive Navigation Between Pages (Priority: P1)

**Goal**: Page-to-page navigation feels instant with immediate visual feedback

**Independent Test**: Time navigation from dashboard to contacts. Target: <1 second with 100ms loading indicator

### Implementation for User Story 2

- [ ] T018 [P] [US2] Create contacts loading skeleton at `apps/web/src/app/(app)/contacts/loading.tsx`
- [ ] T019 [P] [US2] Create ContactsSkeleton component at `apps/web/src/components/sections/contacts-accounts/ContactsSkeleton.tsx`
- [ ] T020 [P] [US2] Create activities loading skeleton at `apps/web/src/app/(app)/activities/loading.tsx`
- [ ] T021 [P] [US2] Create pipeline loading skeleton at `apps/web/src/app/(app)/pipeline/loading.tsx`
- [ ] T022 [P] [US2] Create analytics loading skeleton at `apps/web/src/app/(app)/analytics/loading.tsx`
- [ ] T023 [P] [US2] Create settings loading skeleton at `apps/web/src/app/(app)/settings/loading.tsx`
- [ ] T024 [US2] Create useContacts SWR hook at `apps/web/src/hooks/useContacts.ts` with stale-while-revalidate
- [ ] T025 [US2] Create usePipeline SWR hook at `apps/web/src/hooks/usePipeline.ts`
- [ ] T026 [US2] Create useActivities SWR hook at `apps/web/src/hooks/useActivities.ts`

**Checkpoint**: All main pages show loading skeletons immediately, cached data appears instantly

---

## Phase 5: User Story 3 - Fast Data Operations (Priority: P2)

**Goal**: CRUD operations respond within 1 second, search within 500ms

**Independent Test**: Time create/update/search operations. UI updates immediately with optimistic updates

### Implementation for User Story 3

- [ ] T027 [US3] Add optimistic update to contact creation in `apps/web/src/hooks/useContacts.ts`
- [ ] T028 [US3] Add optimistic update to contact editing in `apps/web/src/hooks/useContacts.ts`
- [ ] T029 [US3] Add debounced search with SWR in `apps/web/src/hooks/useContactSearch.ts`
- [ ] T030 [P] [US3] Add optimistic update to deal/pipeline operations in `apps/web/src/hooks/usePipeline.ts`
- [ ] T031 [US3] Update ContactsAccountsClient to use optimistic hooks at `apps/web/src/app/(app)/contacts/ContactsAccountsClient.tsx`
- [ ] T032 [US3] Add Cache-Control headers to contacts endpoint at `apps/api/src/contacts/contacts.controller.ts`
- [ ] T033 [P] [US3] Add Cache-Control headers to pipeline endpoint at `apps/api/src/pipeline/pipeline.controller.ts`

**Checkpoint**: Create/edit shows immediate feedback, search results appear while typing

---

## Phase 6: User Story 4 - Consistent Performance Under Load (Priority: P2)

**Goal**: Application maintains <3 second loads with 100 concurrent users

**Independent Test**: Load test with 50-100 simulated users, verify response times stay within targets

### Implementation for User Story 4

- [ ] T034 [US4] Update Prisma schema with connection pool settings at `apps/api/prisma/schema.prisma`
- [ ] T035 [US4] Update PrismaService with connection pool warming at `apps/api/src/prisma/prisma.service.ts`
- [ ] T036 [US4] Add request rate limiting/throttling configuration at `apps/api/src/main.ts`
- [ ] T037 [P] [US4] Add Cache-Control headers for static lists (tags, stages) at `apps/api/src/tags/tags.controller.ts`
- [ ] T038 [P] [US4] Add Cache-Control headers for teams/roles at `apps/api/src/teams/teams.controller.ts`

**Checkpoint**: API maintains response times under concurrent load

---

## Phase 7: User Story 5 - Graceful Degradation (Priority: P3)

**Goal**: Users can view cached data and see appropriate indicators when backend is slow/unavailable

**Independent Test**: Simulate slow API (>5s), verify cached data displays with stale indicator

### Implementation for User Story 5

- [ ] T039 [US5] Create StaleDataIndicator component at `apps/web/src/components/ui/StaleDataIndicator.tsx`
- [ ] T040 [US5] Add error boundary with cached fallback at `apps/web/src/components/ErrorBoundary.tsx`
- [ ] T041 [US5] Update SWR hooks to show stale indicator when revalidating fails in `apps/web/src/hooks/useContacts.ts`
- [ ] T042 [US5] Update SWR hooks to show stale indicator in `apps/web/src/hooks/useDashboard.ts`
- [ ] T043 [US5] Add offline detection and indicator at `apps/web/src/hooks/useOnlineStatus.ts`
- [ ] T044 [US5] Integrate StaleDataIndicator into dashboard at `apps/web/src/app/(app)/dashboard/DashboardClient.tsx`

**Checkpoint**: Cached data visible with indicator when backend unavailable

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T045 [P] Add remaining loading.tsx files to settings sub-routes at `apps/web/src/app/(app)/settings/*/loading.tsx`
- [ ] T046 [P] Verify all loading states render correctly across the application
- [ ] T047 Run performance benchmark and document baseline vs new metrics
- [ ] T048 Update quickstart.md with actual measured performance numbers
- [ ] T049 Deploy to production and verify cold start mitigation is working

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - US1 and US2 are both P1, can run in parallel
  - US3 and US4 are both P2, can run in parallel after P1 complete
  - US5 is P3, can start after P2 complete
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Depends on Foundational - No dependencies on other stories
- **User Story 2 (P1)**: Depends on Foundational - Independent of US1, can run in parallel
- **User Story 3 (P2)**: Depends on Foundational - Builds on SWR hooks from US1/US2
- **User Story 4 (P2)**: Depends on Foundational - Independent, backend-focused
- **User Story 5 (P3)**: Depends on SWR hooks from US1/US2/US3

### Within Each User Story

- Skeleton components can be created in parallel [P]
- SWR hooks should be created before page updates that use them
- API changes (Cache-Control headers) can be done in parallel [P]

### Parallel Opportunities

**Phase 1 (Setup)**:
- T001, T002, T003, T005, T006 can all run in parallel

**Phase 2 (Foundational)**:
- T007, T008, T010 can run in parallel

**Phase 3-7 (User Stories)**:
- All loading.tsx files (T012, T018-T023, T045) can run in parallel
- All SWR hooks (T014, T024-T026, T029) can run in parallel (different files)
- All Cache-Control header additions (T032, T033, T037, T038) can run in parallel

---

## Parallel Example: User Story 2

```bash
# Launch all loading skeletons in parallel:
Task: "Create contacts loading skeleton at apps/web/src/app/(app)/contacts/loading.tsx"
Task: "Create activities loading skeleton at apps/web/src/app/(app)/activities/loading.tsx"
Task: "Create pipeline loading skeleton at apps/web/src/app/(app)/pipeline/loading.tsx"
Task: "Create analytics loading skeleton at apps/web/src/app/(app)/analytics/loading.tsx"
Task: "Create settings loading skeleton at apps/web/src/app/(app)/settings/loading.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (health endpoint)
2. Complete Phase 2: Foundational (skeleton components, SWR provider)
3. Complete Phase 3: User Story 1 (dashboard loading optimization)
4. **STOP and VALIDATE**: Test dashboard loads in <2 seconds
5. Deploy and verify cold start mitigation working

### Incremental Delivery

1. Setup + Foundational → Infrastructure ready
2. Add User Story 1 → Dashboard fast → Deploy (MVP!)
3. Add User Story 2 → All navigation fast → Deploy
4. Add User Story 3 → CRUD operations fast → Deploy
5. Add User Story 4 → Load testing passes → Deploy
6. Add User Story 5 → Graceful degradation → Deploy

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Dashboard)
   - Developer B: User Story 2 (Navigation/Loading states)
3. After P1 stories complete:
   - Developer A: User Story 3 (Optimistic updates)
   - Developer B: User Story 4 (Connection pooling)
4. Developer A or B: User Story 5 (Graceful degradation)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story can be independently tested after completion
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- External ping service (T017) requires account setup on UptimeRobot or cron-job.org
