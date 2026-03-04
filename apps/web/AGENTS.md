# SALESRM FRONTEND KNOWLEDGE BASE

## OVERVIEW
Primary Next.js 16 + React 19 frontend app.
Serverless architecture powered by Convex backend (local to this dir).

## STRUCTURE
- apps/web/
  - convex/          # ⚡ Convex backend functions + schema
  - prisma/          # Schema symlink (PostgreSQL reference only)
  - src/app/         # App Router: (app), (auth), (marketing), (onboarding), (public)
  - src/components/  # UI layer (sections, shell, primitives)
  - src/hooks/       # Feature-specific Convex data hooks
  - src/lib/         # Utils, zod validations, analytics, prisma client
  - src/providers/   # PostHog -> Convex -> SWR hierarchy
  - src/types/       # Shared types + Vitest/convex-test units

## WHERE TO LOOK
- Auth/Onboarding Guard: `src/app/(app)/AppLayoutClient.tsx`
- Feature Pages: `src/app/(app)/[feature]/page.tsx` (Server) -> `*Client.tsx` (Client)
- Error Handling: `global-error.tsx` (root), `error.tsx` (app group)
- Pipeline Hotspots: `PipelineDeals.tsx`, `ContactsAccounts.tsx`, `Pipeline-leads.tsx` (1k+ LOC)
- Debugging: `/api/debug/env` (only REST route)
- Backend Logic: `convex/` (not monorepo root)

## CONVENTIONS
- React Compiler: Enabled via `babel-plugin-react-compiler`
- Data Flow: Convex hooks ONLY (useQuery, useMutation). No direct REST.
- Layouts: `AppLayoutClient.tsx` wraps (app) group for shell + state.
- Styles: Tailwind v4 + PostCSS. Space Grotesk (sans), JetBrains Mono (mono).
- Paths: `@/*` -> `./src/*`, `@/convex/*` -> `./convex/*`
- Build: `prisma generate` runs on postinstall/pre-build.

## ANTI-PATTERNS
- No REST calls: Use Convex hooks for all state/data.
- Large Server Actions: Body limit is capped at 2MB.
- Direct Prisma usage: Secondary only, prefer Convex for app state.
- Generic UI: Don't redesign `product-plan` component specs.

## NOTES
- Dependencies: convex ^1.31.6, next-auth ^5.0.0-beta.30, swr ^2.3.8.
- Testing: Vitest for units, Playwright for E2E (see root).
- Config: `next.config.ts` handles compiler and body limit.
