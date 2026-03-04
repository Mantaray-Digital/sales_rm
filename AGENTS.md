# PROJECT KNOWLEDGE BASE

## OVERVIEW

SalesRM — CRM for small/mid-size sales teams. Next.js 16 + React 19 frontend with Convex serverless backend. Multi-tenant, org-scoped, RBAC-enforced.

## STRUCTURE

```
salesrm/
├── convex/              # ⚡ Convex backend — functions, schema, auth, jobs
├── src/
│   ├── app/             # App Router — 5 route groups
│   ├── components/      # UI — sections, shell, primitives
│   ├── hooks/           # Convex data hooks
│   ├── lib/             # Utils, validations, analytics
│   ├── providers/       # PostHog → Convex → SWR hierarchy
│   └── types/           # Shared types + tests
├── public/              # Static assets
├── e2e/                 # Playwright E2E tests
└── product-plan/        # Design specs and UI references
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| Add feature page | `src/app/(app)/` | Server Component + Client wrapper |
| Add backend logic | `convex/[feature]/` | queries.ts + mutations.ts |
| Add/edit data hook | `src/hooks/convex/` | One hook per feature domain |
| Modify UI component | `src/components/sections/` | Organized by feature |
| Edit Convex schema | `convex/schema.ts` | 50+ tables |
| RBAC / permissions | `convex/lib/rbac.ts` | ADMIN=all, MANAGER=own+team, REP=own |
| Auth logic | `convex/auth/` | Convex Auth, email/password |
| Billing / plans | `convex/billing/` | Creem integration, plan limits |
| Cron jobs | `convex/jobs/` | Tasks, sequences, cleanup |
| E2E tests | `e2e/salesrm.spec.ts` | Playwright, serial mode |
| Unit tests | `src/types/__tests__/` | Vitest + convex-test |
| Design specs | `product-plan/sections/` | UI component reference |

## CONVENTIONS

- **Convex modules**: `queries.ts` + `mutations.ts` per feature dir
- **Frontend pages**: Server Component `page.tsx` → Client Component `*Client.tsx`
- **Hooks**: One hook per Convex domain in `src/hooks/convex/use[Feature].ts`
- **Soft deletes**: `deletedAt` on User, Team, Contact, Account, Deal, Activity, Lead, Task, Touchpoint, Feedback
- **Multi-tenancy**: ALL queries scoped by `organizationId`
- **TypeScript paths**: `@/*` → `./src/*`, `@/convex/*` → `./convex/*`
- **Styling**: Tailwind CSS v4, Space Grotesk font, orange/amber/zinc palette
- **Providers**: PostHog → ConvexClient → SWR (root layout)
- **Route groups**: `(app)` auth'd, `(auth)` login/signup, `(marketing)` landing, `(onboarding)` setup, `(public)` forms

## ANTI-PATTERNS

- **DO NOT** redesign or restyle product-plan components
- **DO NOT** make REST calls from frontend — use Convex hooks
- **AVOID** `as any` / `@ts-ignore` / `@ts-expect-error`
- **AVOID** orphaned `TODO` comments without issue references

## COMMANDS

```bash
# Development
npm run dev                # Next.js with Turbopack (port 3000)
npm run dev:convex         # Convex dev server

# Testing
npm run test               # Vitest
npx playwright test        # E2E tests

# Build & Deploy
npm run build              # next build
npx convex deploy          # Convex → production
```

## DEPLOYMENTS

| Environment | Frontend | Convex |
|-------------|----------|--------|
| Local | localhost:3000 | convex dev |
| Production | salesrm.mantaray.digital | chatty-panther-379 |

## NOTES

- No pre-commit hooks — commit anything
- React Compiler enabled in next.config.ts
- Server Actions body limit: 2MB
- Playwright targets production URL, not localhost
- E2E sign-out test is flaky (dropdown interaction)
