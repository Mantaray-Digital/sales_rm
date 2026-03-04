# PROJECT KNOWLEDGE BASE

**Generated:** 2026-03-04
**Commit:** 51948e8
**Branch:** main

## OVERVIEW

SalesRM — CRM for small/mid-size sales teams. Monorepo: Next.js 16 frontend + Convex serverless backend (primary) + Elysia/Bun REST API (secondary). Multi-tenant, org-scoped, RBAC-enforced.

## STRUCTURE

```
salesrm/
├── apps/web/                # Next.js 16 + React 19 frontend (THE app)
│   ├── convex/              # ⚡ PRIMARY BACKEND — Convex functions (NOT at root)
│   ├── src/app/             # App Router — 5 route groups
│   ├── src/components/      # UI layer — sections, shell, ui primitives
│   ├── src/hooks/           # Data layer — Convex hooks bridge
│   └── src/lib/             # Utilities, validations, API client
├── apps/api-elysia/         # Secondary REST API (Elysia + Bun + Prisma)
├── apps/api-deprecated/     # ⛔ Dead NestJS API — DO NOT USE, reference only
├── convex/                  # Empty placeholder (real Convex is apps/web/convex/)
├── product-plan/            # Design specs and UI component references
├── docs/                    # Migration plans, API comparison docs
├── e2e/                     # Playwright E2E tests (1 file, 728 lines)
├── specs/                   # Performance optimization specs
└── docker-compose.yml       # PostgreSQL 16 (port 54321) + Redis 7 (port 63791)
```

## CRITICAL ARCHITECTURE NOTE

⚠️ **CONTEXT.md IS STALE** — Claims NestJS backend. Actual architecture:
- **Convex** = primary backend (all frontend data flows through it)
- **Elysia/Bun** = secondary REST API (may be unused by frontend)
- **NestJS** = deprecated, dead code in `apps/api-deprecated/`

Frontend uses `useQuery`/`useMutation` from Convex — NOT REST calls.

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| Add new feature page | `apps/web/src/app/(app)/` | Server Component + Client wrapper pattern |
| Add backend logic | `apps/web/convex/[feature]/` | queries.ts + mutations.ts |
| Add/edit data hook | `apps/web/src/hooks/convex/` | Convex hook per feature domain |
| Modify UI component | `apps/web/src/components/sections/` | Organized by feature |
| Edit Convex schema | `apps/web/convex/schema.ts` | 50+ tables, 1317 lines |
| RBAC / permissions | `apps/web/convex/lib/rbac.ts` | ADMIN=all, MANAGER=own+team, REP=own |
| Auth logic | `apps/web/convex/auth/` | Convex Auth, email/password |
| Billing / plans | `apps/web/convex/billing/` | Creem integration, plan limits |
| Cron jobs | `apps/web/convex/jobs/` | Tasks, sequences, cleanup, crons |
| REST API endpoints | `apps/api-elysia/src/[module]/routes.ts` | Elysia route pattern |
| DB migrations | `apps/api-elysia/prisma/migrations/` | 7 Prisma migrations |
| E2E tests | `e2e/salesrm.spec.ts` | Playwright, serial mode |
| Unit tests | `apps/web/src/types/__tests__/` | Vitest + convex-test |
| Design specs | `product-plan/sections/` | UI component reference |

## CONVENTIONS

- **Convex modules**: `queries.ts` + `mutations.ts` per feature dir
- **Frontend pages**: Server Component `page.tsx` → Client Component `*Client.tsx`
- **Hooks**: One hook per Convex domain in `src/hooks/convex/use[Feature].ts`
- **Soft deletes**: `deletedAt` field on 10 entities (User, Team, Contact, Account, Deal, Activity, Lead, Task, Touchpoint, Feedback)
- **Multi-tenancy**: ALL queries scoped by `organizationId`
- **TypeScript paths**: `@/*` → `./src/*`, `@/convex/*` → `./convex/*`
- **Styling**: Tailwind CSS v4, Space Grotesk font, orange/amber/zinc palette
- **Providers stack**: PostHog → ConvexClient → SWR (root layout)
- **Route groups**: `(app)` authenticated, `(auth)` login/signup, `(marketing)` landing, `(onboarding)` setup, `(public)` forms
- **Prisma pinned**: v5.22.0 (NOT v7 — adapter issues)

## ANTI-PATTERNS (THIS PROJECT)

- **DO NOT** use `apps/api-deprecated/` for anything — it's dead code
- **DO NOT** redesign or restyle product-plan components (explicit project rule)
- **DO NOT** make REST calls from frontend — use Convex hooks
- **AVOID** `as any` — already 94 instances, do not add more
- **AVOID** adding new `TODO` comments without issue references — already 52 orphaned
- CI type-checking is non-blocking (`|| true`) — don't rely on CI to catch type errors
- `packages/shared/` workspace configured but empty — no shared types exist yet
- Root `convex/` dir is a placeholder — real Convex code is in `apps/web/convex/`

## COMMANDS

```bash
# Development
npm run dev                          # Web + API concurrently
npm run dev:web                      # Next.js only (port 3000)
npm run dev:convex                   # Convex dev server
docker-compose up -d                 # PostgreSQL (54321) + Redis (63791)

# Testing
npm run test                         # Vitest (apps/web)
npx playwright test                  # E2E tests
npx playwright test --ui             # Interactive E2E

# Build & Deploy
npm run build:web                    # prisma generate && next build
npx convex deploy                    # Convex → production
npx vercel --prod                    # Frontend → production

# Database
npx prisma generate --schema=./apps/api-elysia/prisma/schema.prisma
npx prisma migrate dev --schema=./apps/api-elysia/prisma/schema.prisma
npx prisma studio --schema=./apps/api-elysia/prisma/schema.prisma
```

## DEPLOYMENTS

| Environment | Frontend | Convex | API |
|-------------|----------|--------|-----|
| Local | localhost:3000 | convex dev | localhost:3002 |
| Dev | dev-salesrm.mantaraydigitalsolutions.com | accomplished-wolverine-912 | — |
| Prod | salesrm.mantaray.digital | chatty-panther-379 | api-elysia-black.vercel.app |

## NOTES

- **Port conflicts**: PostgreSQL on 54321 (not 5432), Redis on 63791 (not 6379)
- **No pre-commit hooks**: No Husky/lint-staged — commit anything
- **Minimal test coverage**: 6 test files total, CI doesn't run tests
- **React Compiler**: Enabled in next.config.ts
- **Server Actions body limit**: 2MB (next.config.ts)
- **Playwright targets**: Production URL (web-mu-kohl-54.vercel.app), not localhost
- **E2E flaky**: Sign-out test documented as flaky (dropdown interaction)
