# Research: Application Performance Optimization

**Feature**: 001-performance-optimization
**Date**: 2026-01-08

## Research Areas

### 1. Next.js 16 Loading States & Streaming

**Decision**: Use `loading.tsx` files with Suspense boundaries for instant navigation feedback

**Rationale**:
- Next.js App Router has built-in support for `loading.tsx` files
- Shows loading UI immediately while page data fetches
- No additional dependencies required
- Works with server components and streaming

**Alternatives Considered**:
- Manual loading state management: More code, inconsistent UX
- Third-party loading libraries: Unnecessary dependency
- Client-side only rendering: Loses SSR benefits

**Implementation Notes**:
- Add `loading.tsx` to each route directory under `(app)/`
- Use Skeleton components for content placeholders
- Keep loading UI lightweight (<5KB)

---

### 2. SWR Caching Strategy

**Decision**: Use SWR with stale-while-revalidate pattern for client-side data caching

**Rationale**:
- Already installed in the project (v2.3.8)
- Automatic cache revalidation on focus/reconnect
- Optimistic updates built-in
- Deduplication of requests

**Alternatives Considered**:
- React Query/TanStack Query: Would require new dependency
- Manual fetch caching: Complex, error-prone
- Server-side caching only: No offline/stale data support

**Configuration**:
```typescript
// Recommended SWR defaults
{
  revalidateOnFocus: true,
  revalidateOnReconnect: true,
  dedupingInterval: 2000,
  errorRetryCount: 3,
}
```

---

### 3. Prisma Connection Pooling (Neon)

**Decision**: Configure Prisma with PgBouncer connection pooling via Neon's pooler

**Rationale**:
- Neon provides built-in connection pooler
- Reduces connection overhead on serverless
- No code changes needed, just connection string update
- Supports both direct and pooled connections

**Alternatives Considered**:
- Self-hosted PgBouncer: Operational overhead
- No pooling: Connection exhaustion under load
- Prisma Accelerate: Additional cost

**Configuration**:
```
# Direct connection (migrations)
DATABASE_URL="postgresql://..."

# Pooled connection (runtime)
DATABASE_URL="postgresql://...?pgbouncer=true&connection_limit=10"
```

---

### 4. Railway Cold Start Mitigation

**Decision**: Implement health check endpoint with external ping service

**Rationale**:
- Railway sleeps containers after inactivity
- Health endpoint keeps container warm
- External cron service (UptimeRobot, cron-job.org) pings every 5 minutes
- Minimal resource usage

**Alternatives Considered**:
- Always-on Railway plan: Higher cost
- Internal keep-alive scheduler: Still sleeps between requests
- Edge functions: Not suitable for NestJS

**Implementation**:
- Add `/api/v1/health` endpoint returning `{ status: 'ok', timestamp }`
- Configure external service to ping every 5 minutes
- Add connection pool warming on health check

---

### 5. Optimistic Updates Pattern

**Decision**: Implement optimistic updates for CRUD operations using SWR mutate

**Rationale**:
- Instant UI feedback improves perceived performance
- SWR handles rollback on error automatically
- Matches user mental model (action → result)

**Alternatives Considered**:
- Server-first updates: Slower perceived performance
- Local state only: Data inconsistency risk

**Pattern**:
```typescript
// Optimistic update with SWR
const updateContact = async (id, data) => {
  // Optimistically update cache
  mutate('/contacts', (current) =>
    current.map(c => c.id === id ? {...c, ...data} : c),
    false // Don't revalidate yet
  );

  // Send to server
  await api.patch(`/contacts/${id}`, data);

  // Revalidate to sync
  mutate('/contacts');
};
```

---

### 6. Skeleton UI Components

**Decision**: Create reusable Skeleton components using TailwindCSS animations

**Rationale**:
- TailwindCSS already in project
- Consistent loading appearance
- Lightweight (CSS-only animation)
- Accessible (aria-busy, aria-label)

**Alternatives Considered**:
- Third-party skeleton libraries: Unnecessary dependency
- Spinners only: Less informative about content structure
- No loading UI: Poor UX during delays

**Components Needed**:
- `SkeletonText`: For text content
- `SkeletonCard`: For card layouts
- `SkeletonTable`: For data tables
- `SkeletonAvatar`: For user avatars

---

### 7. API Response Caching Headers

**Decision**: Add Cache-Control headers for GET endpoints with appropriate max-age

**Rationale**:
- Browser caching reduces requests
- CDN caching at Vercel edge
- No backend changes for frequently accessed data

**Alternatives Considered**:
- No caching: Every request hits origin
- Long cache times: Stale data issues
- Redis caching: Infrastructure complexity

**Strategy**:
| Endpoint Type | Cache-Control | Reason |
|--------------|---------------|--------|
| User data | private, max-age=60 | Personal, short cache |
| Static lists (tags, stages) | public, max-age=300 | Shared, longer cache |
| Dashboard stats | private, max-age=30 | Frequently changing |

---

## Resolved Unknowns

All technical unknowns from the plan have been researched:

| Unknown | Resolution |
|---------|------------|
| Best loading state approach | Next.js loading.tsx with Suspense |
| Client caching strategy | SWR with stale-while-revalidate |
| Database connection handling | Neon PgBouncer pooler |
| Cold start mitigation | Health endpoint + external ping |
| Optimistic update pattern | SWR mutate with rollback |
| Skeleton UI approach | TailwindCSS-based components |
| API caching | Cache-Control headers |

## Dependencies

No new npm packages required. All solutions use existing dependencies:
- Next.js 16.1 (loading.tsx, Suspense)
- SWR 2.3.8 (caching, optimistic updates)
- TailwindCSS 4 (skeleton animations)
- Prisma 5.22 (connection pooling config)

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Cache invalidation bugs | Medium | Medium | Conservative TTLs, manual invalidation on mutations |
| Optimistic update conflicts | Low | Medium | Server reconciliation, conflict UI |
| External ping service downtime | Low | Low | Multiple ping services, monitoring |
