# Data Model: Application Performance Optimization

**Feature**: 001-performance-optimization
**Date**: 2026-01-08

## Overview

This feature primarily involves optimizing existing data flows rather than creating new entities. The data model focuses on caching metadata and performance monitoring.

## Cache Entities (Client-Side)

### CacheEntry

Represents cached data in the SWR cache.

| Field | Type | Description |
|-------|------|-------------|
| key | string | Cache key (API endpoint path) |
| data | any | Cached response data |
| timestamp | number | Unix timestamp when cached |
| isValidating | boolean | Currently revalidating |
| error | Error \| null | Last error if any |

**Notes**: Managed by SWR, not persisted to database.

### CacheConfig

Configuration for cache behavior per endpoint type.

| Field | Type | Description |
|-------|------|-------------|
| endpoint | string | API endpoint pattern |
| ttl | number | Time-to-live in seconds |
| revalidateOnFocus | boolean | Refresh when window gains focus |
| revalidateOnReconnect | boolean | Refresh on network reconnect |

**Example Configurations**:

```typescript
const cacheConfigs = {
  '/contacts': { ttl: 60, revalidateOnFocus: true },
  '/dashboard/stats': { ttl: 30, revalidateOnFocus: true },
  '/tags': { ttl: 300, revalidateOnFocus: false },
  '/pipeline/stages': { ttl: 300, revalidateOnFocus: false },
};
```

## Loading State Entity (Client-Side)

### LoadingState

Represents the loading status of a component or page.

| Field | Type | Description |
|-------|------|-------------|
| status | 'idle' \| 'loading' \| 'success' \| 'error' | Current state |
| error | string \| null | Error message if failed |
| startedAt | number \| null | When loading began |

## Health Check Entity (API)

### HealthResponse

Response from the health check endpoint.

| Field | Type | Description |
|-------|------|-------------|
| status | 'ok' \| 'degraded' | Service health |
| timestamp | string | ISO 8601 timestamp |
| version | string | API version |
| dbConnected | boolean | Database connectivity |

## Relationships

```
┌─────────────────┐
│   Browser       │
│  ┌───────────┐  │
│  │ SWR Cache │  │
│  │ (memory)  │  │
│  └─────┬─────┘  │
│        │        │
│        ▼        │
│  ┌───────────┐  │
│  │API Client │  │
│  └─────┬─────┘  │
└────────┼────────┘
         │ HTTP
         ▼
┌─────────────────┐
│   API Server    │
│  ┌───────────┐  │
│  │ NestJS    │  │
│  │ Endpoints │  │
│  └─────┬─────┘  │
│        │        │
│        ▼        │
│  ┌───────────┐  │
│  │  Prisma   │  │
│  │ (pooled)  │  │
│  └─────┬─────┘  │
└────────┼────────┘
         │ TCP (pooled)
         ▼
┌─────────────────┐
│  Neon Database  │
│  (PgBouncer)    │
└─────────────────┘
```

## State Transitions

### Page Loading Flow

```
idle → loading → success
         │
         └→ error → (retry) → loading
```

### Cache Lifecycle

```
empty → fetching → cached → stale → revalidating → cached
                     │                    │
                     └────────────────────┘
```

## No Database Schema Changes

This feature does not require database migrations. All performance optimizations are:
- Client-side (SWR caching, loading states)
- Configuration-based (connection pooling)
- Infrastructure (health checks, ping services)
