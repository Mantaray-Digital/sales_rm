# SalesRM — v1.0.0 Release Audit

**Audit start:** 2026-05-31
**Branch:** `sprint-0-hardening`
**Auditor:** Claude (automated release-readiness pass)
**Status:** 🟡 In progress

This is a living document. Findings are tracked with a stable ID (`P{phase}-{n}`), severity, and status. Severities: **Critical** (blocks release / exploitable / data loss), **High** (must fix before GA), **Medium** (should fix), **Low** (nice to have / cosmetic).

Status legend: 🔴 Open · 🟡 In progress · 🟢 Fixed · ⚪ Deferred (with rationale) · 🔵 Accepted (won't fix)

---

## Project Map

| Aspect          | Detail                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------ |
| Product         | SalesRM — multi-tenant CRM (pipeline, contacts/accounts, leads, deals, analytics)          |
| Framework       | Next.js 16.1.1 (App Router, React 19.2, React Compiler on)                                 |
| Language        | TypeScript 5.9 (strict mode)                                                               |
| Styling         | Tailwind CSS v4, Space Grotesk, lucide-react icons                                         |
| Backend         | Convex 1.32 (serverless functions + realtime DB), 50+ tables                               |
| Auth            | Convex Auth (`@convex-dev/auth`) — email/password, bcryptjs                                |
| Rate limiting   | `@convex-dev/rate-limiter`                                                                 |
| Analytics       | PostHog (`posthog-js`)                                                                     |
| Email           | Resend                                                                                     |
| Billing         | Creem (webhook at `convex/billing/webhookHandler`)                                         |
| Package manager | pnpm 10.11.0                                                                               |
| Deploy target   | Vercel (frontend) + Convex Cloud (`chatty-panther-379`), domain `salesrm.mantaray.digital` |
| Node            | >=20                                                                                       |

**Route groups:** `(app)` authed · `(auth)` login/signup · `(marketing)` landing · `(onboarding)` setup · `(public)` forms. ~30 routes, all server-rendered on demand (`ƒ`) except `/manifest.webmanifest`.

**Source size:** ~258 TS/TSX files, ~53k LOC (excluding `_generated`).

---

## Baseline (2026-05-31)

| Check                  | Command             | Result                                                    |
| ---------------------- | ------------------- | --------------------------------------------------------- |
| Type-check             | `tsc --noEmit`      | ✅ **PASS** (0 errors)                                    |
| Lint                   | `eslint`            | ✅ PASS, 0 errors — ⚠️ **280 warnings**                   |
| Unit/integration tests | `vitest run`        | ✅ **PASS** (22 tests, 2 files)                           |
| Production build       | `next build`        | ✅ **PASS** (30 routes)                                   |
| Dependency audit       | `pnpm audit --prod` | ❌ **42 vulns** (1 critical, 13 high, 25 moderate, 3 low) |

**Lint warning breakdown (280):**
| Rule | Count |
|------|-------|
| `@typescript-eslint/no-explicit-any` | 130 |
| `@typescript-eslint/no-unused-vars` | 121 |
| `react-hooks/set-state-in-effect` | 9 |
| `@next/next/no-img-element` | 9 |
| `react-hooks/purity` | 5 |
| `@typescript-eslint/no-unused-expressions` | 3 |
| `react-hooks/exhaustive-deps` | 2 |

**Note:** `next.config.ts` sets `typescript.ignoreBuildErrors: true` (build skips type validation). Mitigated by separate `tsc` in CI, but a real risk if CI is bypassed. Tracked as P2/P10 item.

---

## Tooling Inventory & Gaps

| Tool                    | Present? | Notes                                                                                                           |
| ----------------------- | -------- | --------------------------------------------------------------------------------------------------------------- |
| TypeScript strict       | ✅       | `strict: true`                                                                                                  |
| ESLint                  | ✅       | next/core-web-vitals + next/typescript                                                                          |
| Prettier                | ❌       | No formatter configured — formatting not enforced                                                               |
| Vitest                  | ✅       | jsdom, but no coverage thresholds set                                                                           |
| Playwright (E2E)        | ✅       | Targets **production URL**, not localhost — can't run in CI safely                                              |
| Pre-commit hooks        | ❌       | None (Husky/lint-staged absent) — confirmed in AGENTS.md                                                        |
| CI                      | ⚠️       | `.github/workflows/ci.yml` runs **only** lint + type-check on PRs to main. No tests, no build, no security scan |
| Dependency audit in CI  | ❌       | Not wired                                                                                                       |
| `.env.example`          | ✅       | Present but minimal                                                                                             |
| `CHANGELOG.md`          | ❌       | Missing                                                                                                         |
| `LICENSE`               | ❌       | Missing                                                                                                         |
| Security headers        | ❌       | None in `next.config.ts` (no CSP/HSTS/X-Frame-Options)                                                          |
| Error tracking (Sentry) | ❓       | TBD (Phase 9)                                                                                                   |
| Health check endpoint   | ❓       | TBD (Phase 9)                                                                                                   |

---

## Findings

### Phase 1 — Discovery & Baseline ✅ complete

| ID   | Severity | Status  | Finding                                                                                                                      |
| ---- | -------- | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| P1-1 | High     | 🔴 Open | CI pipeline incomplete: runs only lint + type-check. No test, build, or security-scan steps. (→ Phase 10)                    |
| P1-2 | Medium   | 🔴 Open | No Prettier / formatting enforcement; no pre-commit hooks. (→ Phase 10)                                                      |
| P1-3 | Medium   | 🔴 Open | `next.config.ts` `ignoreBuildErrors: true` masks type errors at build time. (→ Phase 2/10)                                   |
| P1-4 | Low      | 🔴 Open | README "Scripts" table lists `npm run dev:convex` which doesn't exist (actual: `dev:backend`). Minor doc drift. (→ Phase 10) |
| P1-5 | High     | 🔴 Open | Test coverage is minimal: 2 test files / 22 tests for ~53k LOC. No coverage thresholds. (→ Phase 8)                          |

### Phase 3 — Security ✅ complete

| ID       | Severity     | Status       | Finding & Resolution                                                                                                                                                                                                                                                                                                |
| -------- | ------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P3-1     | Critical     | 🟢 Fixed     | `protobufjs` RCE (transitive via posthog-js→opentelemetry). Pinned ≥7.5.6 via pnpm override (now 7.6.2).                                                                                                                                                                                                            |
| P3-2     | High         | 🟢 Fixed     | Next.js 16.1.1 middleware/proxy bypass, SSRF (WebSocket upgrade), Server-Component DoS. Bumped to 16.2.6 (+ eslint-config-next).                                                                                                                                                                                    |
| P3-3     | High         | 🟢 Fixed     | No HTTP security headers. Added CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy in `next.config.ts` (prod-gated). Verified emitted via `next start` + curl. `/f/` forms intentionally exempt from frame-deny (embeddable).                                                  |
| **P3-4** | **Critical** | 🟢 **Fixed** | **Account takeover:** `auth/mutations.forgotPassword` returned the reset token to the caller (`_internal.token`). Any unauthenticated caller could request a reset for any email and read the token → full takeover. Removed token from response; reset link now emailed server-side via scheduled internal action. |
| P3-5     | High         | 🟢 Fixed     | Password-reset tokens minted with `Math.random()` (not a CSPRNG) in `auth/mutations.ts` and `lib/utils.ts`. Replaced with `crypto.getRandomValues`. (`teams/mutations.ts` invite tokens were already CSPRNG.)                                                                                                       |
| P3-6     | High         | 🟢 Fixed     | Password-reset email was **never sent** (`sendPasswordReset` action never invoked) — feature was broken. Now scheduled from `forgotPassword`; action converted to `internalAction` so it can't be abused as a branded-phishing relay. Requires `SITE_URL` env var (falls back to prod domain).                      |
| P3-7     | Medium       | 🟢 Fixed     | Signup performed **no server-side password-strength validation** (only client-side; API-bypassable). Added shared `validatePasswordStrength` enforced in both signup (`convex/auth.ts`) and `resetPassword`.                                                                                                        |
| P3-8     | Low          | 🟢 Fixed     | Creem webhook signature compared with `===` (timing side-channel). Replaced with constant-time comparison.                                                                                                                                                                                                          |
| P3-9     | Medium       | 🔴 Open      | `apiBulkOperation` and `dataExport` rate limits are defined in `rateLimiter.ts` but **never consumed** — bulk ops and exports are unthrottled. (→ deferred, see below)                                                                                                                                              |
| P3-10    | Low          | 🔵 Accepted  | PostHog project key hardcoded in `PostHogProvider.tsx`. `phc_` keys are publishable by design (not a secret). Recommend moving to `NEXT_PUBLIC_POSTHOG_KEY` for multi-env; left as-is to avoid silently disabling prod analytics (no access to Vercel env).                                                         |

**Verified after all Phase 3 changes:** `pnpm audit` clean (0 vulns), `tsc` 0 errors, `vitest` 33 passed, `next build` green, security headers confirmed live.

### Phase 5 — Accessibility (early fix)

| ID   | Severity | Status   | Finding                                                                                                                        |
| ---- | -------- | -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| P5-1 | High     | 🟢 Fixed | `layout.tsx` viewport set `maximumScale: 1, userScalable: false` — blocks zoom (WCAG 2.1 SC 1.4.4). Removed both restrictions. |

### Phase 6 — SEO ✅ complete

| ID       | Severity | Status       | Finding & Resolution                                                                                                                                                                                                                                    |
| -------- | -------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P6-1** | **High** | 🟢 **Fixed** | **Middleware redirected `/robots.txt`, `/sitemap.xml`, and `/manifest.webmanifest` to `/signin`** for logged-out requests (not in matcher exclusions) — crawlers were bounced and the PWA manifest 302'd. Added them to the matcher negative-lookahead. |
| P6-2     | High     | 🟢 Fixed     | No `robots.txt`. Added `app/robots.ts`: allow `/`, disallow all authed/token routes, reference sitemap + host. Verified served.                                                                                                                         |
| P6-3     | High     | 🟢 Fixed     | No `sitemap.xml`. Added `app/sitemap.ts` with public routes (`/`, `/signin`, `/signup`). Verified served.                                                                                                                                               |
| P6-4     | Medium   | 🟢 Fixed     | Sparse metadata. Added `metadataBase`, title template, OpenGraph, Twitter card, canonical, keywords, and default `robots` index directives in root `layout.tsx`.                                                                                        |
| P6-5     | High     | 🟢 Fixed     | Authed CRM pages had no `noindex` — risk of indexing private data. Added `robots: { index:false, follow:false, nocache:true }` to `(app)/layout.tsx`.                                                                                                   |
| P6-6     | Medium   | 🟢 Fixed     | No structured data. Added JSON-LD (`Organization` + `SoftwareApplication`) to the marketing layout.                                                                                                                                                     |
| P6-7     | Low      | ⚪ Deferred  | No OG/Twitter share image (1200×630). Metadata structure is ready; needs a design asset. Recommend `app/opengraph-image.tsx` (next/og) as fast-follow.                                                                                                  |
| P6-8     | Low      | ⚪ Deferred  | Per-page titles for auth pages — pages are client components; would need server-layout metadata split. Root title template covers them adequately for now.                                                                                              |

---

### Phase 9 — Observability & Operations ✅ (core)

| ID   | Severity | Status      | Finding & Resolution                                                                                                                                                                                                       |
| ---- | -------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P9-1 | Medium   | 🟢 Fixed    | No health endpoint. Added `GET /api/health` (liveness + Convex-config readiness, `no-store`), allow-listed in middleware. Verified 200.                                                                                    |
| P9-2 | Low      | 🟢 Fixed    | No root `not-found` page. Added branded `app/not-found.tsx`.                                                                                                                                                               |
| P9-3 | Low      | 🟢 OK       | Error boundaries (`(app)/error.tsx`, `global-error.tsx`) present and don't leak stack traces (Next sanitizes server errors; digest shown for support).                                                                     |
| P9-4 | Medium   | ⚪ Deferred | No error-tracking integration (Sentry). Boundaries already have `console.error` hook points. Recommend `@sentry/nextjs` gated on `NEXT_PUBLIC_SENTRY_DSN` (prod only). Not installed — needs a DSN + Vercel/Convex config. |
| P9-5 | Low      | ⚪ Deferred | ~21 `console.log` debug/stub prints in `src/` (see Phase 2 note). Many mark unimplemented UI actions — captured as **known limitations** in RELEASE_NOTES rather than silently logged.                                     |

### Phase 10 — Release Hygiene ✅ (core)

| ID    | Severity | Status      | Finding & Resolution                                                                                                                                                                       |
| ----- | -------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P10-1 | High     | 🟢 Fixed    | CI ran only lint + type-check. Now: install → type-check → lint → **test → build → security audit** (`--audit-level high`), with pnpm cache.                                               |
| P10-2 | Medium   | 🟢 Fixed    | No `CHANGELOG.md` → added with v1.0.0 entry (Keep a Changelog format).                                                                                                                     |
| P10-3 | Medium   | 🟢 Fixed    | No `LICENSE` → added proprietary "all rights reserved" notice (private commercial product). **Confirm with legal before GA.**                                                              |
| P10-4 | Low      | 🟢 Fixed    | README script drift (`dev:convex` ✗). Fixed script table; added env-var matrix + deployment + health-check docs.                                                                           |
| P10-5 | Medium   | 🟢 Fixed    | No pre-commit hooks. Added husky + lint-staged (eslint + prettier on staged files) and Prettier config (P1-2).                                                                             |
| P10-6 | —        | 🟢 OK       | Version already `1.0.0` in `package.json`. Git tag prepared but **not pushed** (awaiting go decision).                                                                                     |
| P1-3  | Medium   | 🔵 Accepted | `next.config.ts` `ignoreBuildErrors: true` — kept (Convex 50-table schema triggers TS2589 at build). Mitigated: CI runs dedicated `tsc --noEmit`. Comment updated to point at the CI gate. |

## Deferred / Accepted

| ID    | Decision    | Rationale                                                                                                                                                                                                                                                  |
| ----- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P3-9  | ⚪ Deferred | Wiring `apiBulkOperation`/`dataExport` limits into every bulk mutation touches many files and needs per-handler keys (user/org). Auth + public-form + invite endpoints (the brute-force surface) ARE rate-limited. Track as fast-follow; not a GA blocker. |
| P3-10 | 🔵 Accepted | `phc_` PostHog key is publishable by design; not a leaked secret.                                                                                                                                                                                          |

---

## Decision Log

| Date       | Decision                                                                | Rationale                                                                               |
| ---------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 2026-05-31 | Adopt phased audit per release checklist; pause/report after each phase | Per task instructions                                                                   |
| 2026-05-31 | Keep Playwright E2E pointed at prod for now; add localhost smoke for CI | E2E rewrite is out of scope for sprint-0; `scripts/e2e-smoke.mjs` already targets local |
