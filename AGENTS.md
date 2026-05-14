# PROJECT KNOWLEDGE BASE

## OVERVIEW

SalesRM — CRM for small/mid-size sales teams. Next.js 16 + React 19 frontend with Convex serverless backend. Multi-tenant, org-scoped, RBAC-enforced. TypeScript strict mode throughout.

## COMMANDS

```bash
# Development
npm run dev                # Next.js + Convex in parallel (Turbopack, port 3000)
npm run dev:frontend       # Next.js only
npm run dev:backend        # Convex dev server only

# Linting & Type-checking
npm run lint               # ESLint (next/core-web-vitals + next/typescript)
npm run type-check         # tsc --noEmit

# Testing — Vitest (unit/integration)
npm run test               # vitest run (all tests, single pass)
npm run test:watch         # vitest (watch mode)
npx vitest run path/to/file.test.ts           # single test file
npx vitest run -t "test name"                 # single test by name
npx vitest run convex/contacts/__tests__/     # all tests in a directory

# Testing — Playwright (E2E, targets production URL)
npx playwright test                           # all E2E tests
npx playwright test --grep "AUTH-001"         # single test by title

# Build & Deploy
npm run build              # next build
npx convex deploy          # Convex → production
```

## STRUCTURE

```
salesrm/
├── convex/              # Convex backend — functions, schema, auth, jobs
│   ├── schema.ts        # 50+ tables, enums, indexes (1300+ lines)
│   ├── lib/             # auth.ts, rbac.ts, permissions.ts, rateLimiter.ts
│   ├── [feature]/       # queries.ts + mutations.ts per domain
│   └── _generated/      # Auto-generated — DO NOT EDIT
├── src/
│   ├── app/             # App Router — 5 route groups
│   ├── components/      # UI — sections/, shell/, primitives
│   ├── hooks/convex/    # One hook per feature domain (useContacts, useDeals, etc.)
│   ├── hooks/           # Composed page hooks (useContactsPage, usePipelinePage)
│   ├── lib/             # Utils, validations, analytics
│   ├── providers/       # PostHog → ConvexClient → SWR hierarchy
│   └── types/           # Shared types + type tests
├── e2e/                 # Playwright E2E tests (serial, production URL)
└── product-plan/        # Design specs — DO NOT restyle
```

## CODE STYLE

### Imports

Order: React/Next → Convex → third-party → local. Use `import type` for type-only imports. Blank line after `"use client"`.

```typescript
"use client";

import { useCallback, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
import { analytics } from "@/lib/analytics";
```

### Naming

| Element | Convention | Example |
|---------|-----------|---------|
| Components | PascalCase, suffix by role | `CreateDealModal`, `ContactsSkeleton`, `DashboardClient` |
| Component files | PascalCase | `CreateDealModal.tsx`, `ContactsAccountsClient.tsx` |
| Feature dirs | kebab-case | `pipeline-deals/`, `contacts-accounts/` |
| Hooks | `use[Feature]` | `useContacts()`, `useCreateDeal()` |
| Hook files | camelCase | `useContacts.ts`, `usePipelinePage.ts` |
| Convex functions | camelCase verbs | `create`, `update`, `remove`, `list`, `getById` |
| Convex bulk ops | `bulk[Action]` | `bulkDelete`, `bulkUpdateTags`, `bulkMoveStage` |
| Variables | camelCase | `sessionId`, `isLoading`, `filteredContacts` |
| Constants | UPPER_SNAKE | `MAX_FETCH_LIMIT`, `PRIORITIES` |
| DB fields | camelCase | `organizationId`, `createdAt`, `deletedAt`, `ownerId` |

### TypeScript

- **Strict mode** enabled — no implicit any
- **Path aliases**: `@/*` → `./src/*`, `@/convex/*` → `./convex/*`
- **Prop types**: `interface [Component]Props { ... }` above the component
- **Convex IDs**: Always `Id<"tableName">`, never raw strings
- **Enums**: `v.union(v.literal("A"), v.literal("B"))` in schema, `type X = "A" | "B"` in frontend
- **Return types**: Inferred for hooks and handlers; explicit for utility functions
- **NEVER** use `as any`, `@ts-ignore`, or `@ts-expect-error`

### Functions & Components

- `"use client"` on all client components and all hooks
- **Named exports** for everything — no default exports except `page.tsx`
- **Function declarations** for components and hooks: `export function useContacts() {}`
- **Arrow functions** for callbacks, `useCallback` wrappers, and event handlers
- **Async/await** everywhere — no `.then()` chains

### Error Handling

**Convex backend** — Throw `ConvexError` with user-facing messages:
```typescript
if (!session || session.expiresAt < Date.now()) throw new ConvexError("Unauthorized");
if (!user || user.deletedAt) throw new ConvexError("User not found");
if (contact.organizationId !== user.organizationId) throw new ConvexError("Contact not found");
```

**Frontend hooks** — try/catch with `isLoading`/`error` state + analytics:
```typescript
setIsLoading(true); setError(null);
try {
  const result = await mutation({ sessionId, ...data });
  analytics.feature.action(result);
  return result;
} catch (e) {
  const message = e instanceof Error ? e.message : "Failed to do X";
  setError(message);
  throw e;
} finally { setIsLoading(false); }
```

**Bulk operations** — Collect errors, continue processing, return partial results.

### Styling

- **Tailwind CSS v4** with `dark:` variant for all colors
- **Palette**: orange/amber for primary, zinc for neutrals
- **Font**: Space Grotesk
- **Utility merging**: `clsx()` + `tailwind-merge` via `cn()` helper
- **Icons**: `lucide-react` exclusively

## CONVENTIONS

- **Convex modules**: Every feature has `queries.ts` (reads) + `mutations.ts` (writes)
- **Auth first**: Every handler starts with session validation → user lookup → org check
- **Org scoping**: ALL queries filter by `organizationId` — no exceptions
- **RBAC**: ADMIN/owner=all, MANAGER=team (via `teamMemberIds`), REP=own (`ownerId`)
- **Soft deletes**: Filter `deletedAt === undefined` on read, `patch({ deletedAt: Date.now() })` on delete
- **Frontend pages**: `page.tsx` (reads search params) → `*Client.tsx` (renders UI)
- **Hooks**: `src/hooks/convex/use[Feature].ts` wraps raw Convex calls; `use[Feature]Page.ts` composes multiple hooks
- **Route groups**: `(app)` auth'd, `(auth)` login/signup, `(marketing)` landing, `(onboarding)` setup, `(public)` forms
- **Convex indexes**: Every table has `by_organization` minimum; compound indexes for filtered queries

## TESTING

**Vitest** (unit/integration) — `jsdom` environment, globals enabled, `@testing-library/jest-dom` matchers.

- **Type tests**: `src/types/__tests__/` — validate type shapes with `describe`/`it`/`expect`
- **Convex tests**: `convex/[feature]/__tests__/` — use `convex-test` to test queries/mutations against real schema
- **Test setup**: `convex/test.setup.ts` exports `modules = import.meta.glob("./**/*.ts")`
- **Pattern**: Create org → create user → create session → call query/mutation → assert

```typescript
const t = convexTest(schema, modules);
const orgId = await t.run(async (ctx) => ctx.db.insert("organizations", { ... }));
const userId = await t.run(async (ctx) => ctx.db.insert("users", { organizationId: orgId, ... }));
const authed = t.withIdentity({
  subject: userId,
  issuer: "https://example.com",
  tokenIdentifier: `https://example.com|${userId}`,
});
const result = await authed.query(api.contacts.queries.listLegacy, {});
expect(result.data).toHaveLength(0);
```

**Playwright** (E2E) — Serial mode, 1 worker, targets production URL, 60s timeout. Tests in `e2e/salesrm.spec.ts`.

## ANTI-PATTERNS

- **DO NOT** edit `convex/_generated/` — auto-generated by Convex
- **DO NOT** make REST/fetch calls from frontend — use Convex hooks
- **DO NOT** query without org scope — every query MUST filter by `organizationId`
- **DO NOT** hard-delete — use soft delete for entities with `deletedAt` field
- **DO NOT** redesign or restyle `product-plan/` components
- **DO NOT** call external APIs from Convex queries/mutations — use `convex/actions/`
- **AVOID** `v.any()` in schema — prefer typed validators
- **AVOID** orphaned `TODO` comments without issue references

## NOTES

- Package manager: pnpm (v10.11.0)
- No pre-commit hooks
- React Compiler enabled in next.config.ts
- Server Actions body limit: 2MB
- Playwright targets production URL, not localhost
- Hierarchical AGENTS.md files exist in `convex/`, `src/hooks/`, `src/components/`
