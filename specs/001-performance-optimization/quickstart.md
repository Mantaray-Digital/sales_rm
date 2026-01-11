# Quickstart: Performance Optimization Implementation

**Feature**: 001-performance-optimization
**Date**: 2026-01-08

## Prerequisites

- Node.js 20+
- Access to Railway dashboard (API environment variables)
- Access to Vercel dashboard (Web environment variables)
- Access to Neon dashboard (connection pooler URL)

## Implementation Order

Execute tasks in this order for optimal results:

### Phase 1: Backend Infrastructure (API)

1. **Add Health Check Endpoint**
   - Create `apps/api/src/health/health.module.ts`
   - Create `apps/api/src/health/health.controller.ts`
   - Register in `app.module.ts`
   - Test: `curl http://localhost:3001/api/v1/health`

2. **Configure Connection Pooling**
   - Get pooler URL from Neon dashboard
   - Update Railway `DATABASE_URL` to use pooler
   - Update Prisma schema with `?pgbouncer=true`
   - Test: Deploy and verify connections

3. **Set Up Keep-Alive Ping**
   - Register at UptimeRobot or cron-job.org
   - Configure 5-minute ping to `/api/v1/health`
   - Verify cold start time reduced

### Phase 2: Frontend Loading States (Web)

4. **Create Skeleton Components**
   - Create `apps/web/src/components/ui/Skeleton.tsx`
   - Include variants: Text, Card, Table, Avatar
   - Test: Render in isolation

5. **Add loading.tsx Files**
   - Add to `apps/web/src/app/(app)/dashboard/loading.tsx`
   - Add to `apps/web/src/app/(app)/contacts/loading.tsx`
   - Add to other protected routes
   - Test: Observe loading states during navigation

### Phase 3: Client-Side Caching (Web)

6. **Create SWR Hooks**
   - Create `apps/web/src/hooks/useContacts.ts`
   - Create `apps/web/src/hooks/useDashboard.ts`
   - Configure SWR with stale-while-revalidate
   - Test: Network tab shows cached responses

7. **Implement Optimistic Updates**
   - Update contact mutation functions
   - Add optimistic update patterns
   - Test: UI updates immediately before server response

### Phase 4: Caching Headers (API)

8. **Add Cache-Control Headers**
   - Create `apps/api/src/common/interceptors/cache-control.interceptor.ts`
   - Configure per-endpoint cache rules
   - Test: Response headers include Cache-Control

## Quick Verification Commands

```bash
# Test health endpoint
curl -w "\nTime: %{time_total}s\n" https://salesrm-api-production.up.railway.app/api/v1/health

# Test page load time (requires browser dev tools)
# Navigate to /dashboard, check Network tab for timing

# Test cache headers
curl -I https://salesrm-api-production.up.railway.app/api/v1/contacts \
  -H "Authorization: Bearer <token>"
```

## Success Metrics to Verify

| Metric | Target | How to Measure |
|--------|--------|----------------|
| Initial page load | < 2s | Browser DevTools Performance |
| Navigation time | < 1s | Browser DevTools Performance |
| Loading indicator | < 100ms | Visual observation |
| API cold start | < 500ms | Health endpoint after 30min idle |
| Cache hit rate | > 80% | Browser DevTools Network |

## Rollback Plan

If issues arise:

1. **Health endpoint issues**: Remove from `app.module.ts`, disable external ping
2. **Connection pooling issues**: Revert `DATABASE_URL` to direct connection
3. **Loading state issues**: Remove `loading.tsx` files
4. **SWR caching issues**: Disable caching in SWR config
5. **Cache header issues**: Remove interceptor from module

## Files to Create/Modify

### New Files
- `apps/api/src/health/health.module.ts`
- `apps/api/src/health/health.controller.ts`
- `apps/api/src/common/interceptors/cache-control.interceptor.ts`
- `apps/web/src/components/ui/Skeleton.tsx`
- `apps/web/src/app/(app)/dashboard/loading.tsx`
- `apps/web/src/app/(app)/contacts/loading.tsx`
- `apps/web/src/hooks/useContacts.ts`
- `apps/web/src/hooks/useDashboard.ts`

### Modified Files
- `apps/api/src/app.module.ts` - Register health module
- `apps/api/prisma/schema.prisma` - Connection pooling config
- Railway environment variables - DATABASE_URL
