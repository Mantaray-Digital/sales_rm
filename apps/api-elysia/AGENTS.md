# ELYSIA REST API KNOWLEDGE BASE

## OVERVIEW

Secondary REST API — Elysia framework on Bun runtime + Prisma/PostgreSQL. 24 route modules. May be unused by frontend (Convex is primary). Deployed to Vercel.

## STRUCTURE

```
api-elysia/
├── src/
│   ├── index.ts             # App entry — Elysia app with CORS, Swagger, JWT, route groups
│   ├── db.ts                # Prisma client + soft-delete middleware (transparent filtering)
│   ├── auth/
│   │   ├── routes.ts        # Register, login, refresh token
│   │   ├── password-reset-routes.ts  # Forgot/reset password
│   │   └── plugin.ts        # JWT middleware — Bearer token validation via .derive()
│   ├── [module]/routes.ts   # Feature routes (20 modules)
│   ├── jobs/scheduler.ts    # Croner-based cron jobs (5 jobs)
│   ├── types/permissions.ts # RBAC permission definitions
│   └── health/routes.ts     # Health check endpoints
├── prisma/
│   ├── schema.prisma        # 42KB, mirrors Convex schema.ts
│   └── migrations/          # 7 migrations (init → lead stages v2)
└── vercel.json              # Bun runtime deployment config
```

## WHERE TO LOOK

| Task | File |
|------|------|
| Add new API module | Create `src/[module]/routes.ts`, register in `src/index.ts` |
| Auth middleware | `src/auth/plugin.ts` — JWT Bearer validation |
| Database client | `src/db.ts` — Prisma + soft-delete middleware |
| Cron jobs | `src/jobs/scheduler.ts` — 5 scheduled tasks |
| RBAC definitions | `src/types/permissions.ts` |
| API documentation | Swagger at `/api/docs` (via @elysiajs/swagger) |

## CONVENTIONS

- **Route pattern**: Each module exports `[name]Routes` (Elysia instance with prefix) + `[name]RoutesRaw`
- **Auth**: Protected routes use JWT middleware via `.derive()` with Bearer token
- **Public routes**: Forms and invitations in separate group without auth
- **API prefix**: All routes under `/api/v1/`
- **Soft deletes**: Prisma middleware in `db.ts` auto-filters and converts deletes to updates
- **Runtime**: Bun (not Node.js) — use `bun run` for local dev

## ANTI-PATTERNS

- **DO NOT** add `as any` — already 31 instances across route files
- **DO NOT** assume frontend uses this API — Convex is the primary data layer
- Dashboard metrics are hardcoded (TODOs for revenueTarget, avgSalesCycle)
- Scheduler has unimplemented time-based trigger rule processing

## NOTES

- Production URL: https://api-elysia-black.vercel.app/api/v1
- Prisma pinned to v5.22.0 — do NOT upgrade to v7
- Bun deployment via Vercel with custom build: `bun build src/index.ts --outfile=api/index.js --target=bun`
- Schema is separate from Convex schema — they may drift
