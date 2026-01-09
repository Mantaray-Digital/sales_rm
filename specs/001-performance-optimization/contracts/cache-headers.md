# Cache Headers Contract

**Feature**: 001-performance-optimization
**Date**: 2026-01-08

## Overview

Defines the Cache-Control headers for API responses to enable browser and CDN caching.

## Header Specifications

### User-Specific Data (Private Cache)

Endpoints that return user-specific data must use private caching.

```
Cache-Control: private, max-age=60, stale-while-revalidate=120
```

| Endpoint Pattern | max-age | stale-while-revalidate |
|-----------------|---------|------------------------|
| GET /contacts | 60s | 120s |
| GET /contacts/:id | 60s | 120s |
| GET /dashboard/stats | 30s | 60s |
| GET /activities | 60s | 120s |
| GET /pipeline | 60s | 120s |

### Shared/Static Data (Public Cache)

Endpoints that return organization-wide static data can use public caching.

```
Cache-Control: public, max-age=300, stale-while-revalidate=600
```

| Endpoint Pattern | max-age | stale-while-revalidate |
|-----------------|---------|------------------------|
| GET /tags | 300s | 600s |
| GET /pipeline/stages | 300s | 600s |
| GET /teams | 300s | 600s |
| GET /roles | 300s | 600s |

### No Cache

Endpoints that should never be cached.

```
Cache-Control: no-store, no-cache, must-revalidate
```

| Endpoint Pattern | Reason |
|-----------------|--------|
| POST /auth/* | Authentication tokens |
| GET /health | Real-time status |

## Implementation

### NestJS Interceptor

```typescript
// cache-control.interceptor.ts
@Injectable()
export class CacheControlInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const response = context.switchToHttp().getResponse();
    const request = context.switchToHttp().getRequest();

    return next.handle().pipe(
      tap(() => {
        if (request.method === 'GET') {
          const cacheConfig = this.getCacheConfig(request.path);
          if (cacheConfig) {
            response.setHeader('Cache-Control', cacheConfig);
          }
        }
      })
    );
  }
}
```

## Invalidation Strategy

Cache is automatically invalidated when:
1. `max-age` expires
2. User performs mutation (POST/PATCH/DELETE)
3. Manual invalidation via SWR `mutate(key)`

Client-side SWR will:
1. Serve stale data immediately
2. Revalidate in background
3. Update UI when fresh data arrives
