# SalesRM v1.0.0 — Release Notes

**Date:** 2026-05-31
**Build:** Next.js 16.2.6 · React 19.2 · Convex 1.32 · Node ≥20

SalesRM is a multi-tenant CRM for small and mid-size sales teams: visual pipeline
management, contact/account and lead tracking, activities & tasks, dashboards and
analytics, embeddable lead-capture forms, RBAC, and subscription billing.

---

## Highlights

- **Visual sales pipeline** — deal stages, close-won/lost flows, expected close dates.
- **Contacts & accounts** — ownership, tags, health status, detail drawers.
- **Leads** — stages, temperature/priority, snooze, activity logging, conversion.
- **Activities & tasks** — logging, reminders, due dates.
- **Dashboard & analytics** — pipeline metrics and reporting.
- **Public lead-capture forms** — embeddable on customer sites (per-form domain allowlist).
- **Teams, roles & RBAC** — Admin / Manager / Rep plus custom roles; org-scoped data.
- **Auth** — email/password (bcrypt), password reset by email, team invitations.
- **Billing** — Creem subscriptions via signed webhooks.
- **PWA** — installable with an offline shell; PostHog product analytics.

## Security & hardening in this release

- **All known dependency vulnerabilities resolved** (42 → 0), including a critical
  `protobufjs` RCE and 13 high-severity Next.js advisories (Next → 16.2.6).
- **Closed a critical account-takeover hole**: password-reset tokens are no longer
  returned to the client; reset links are delivered by email server-side only.
- Reset/invite tokens use a **CSPRNG**; password strength is enforced **server-side**
  on both signup and reset.
- **HTTP security headers** added (CSP, HSTS, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy). Public forms remain embeddable by design.
- **Rate limiting** on all auth, invitation, and public-form endpoints; constant-time
  webhook signature verification.
- Authenticated routes are **`noindex`**; added `robots.txt`, `sitemap.xml`, OpenGraph/
  Twitter metadata, and JSON-LD. Added `/api/health` for liveness/readiness.

---

## Known limitations

These ship in v1.0.0 and are tracked for fast-follow:

1. **Non-functional UI controls (no-op stubs).** Several buttons are present but not
   yet wired to backend logic — they currently do nothing:
   - Contacts: **CSV import**, **contact photo upload**.
   - Leads: **bulk delete / bulk move / bulk assign owner**.
   - Pipeline: **bulk tag**, **bulk assign owner**, **complete task**, **set default
     stage**, and **won/lost reason create/update/delete**.
   - Shell: **global search** (input present, no results).
     > Recommendation: hide these controls or finish them before broad GA to avoid
     > dead-end interactions.
2. **Unthrottled bulk operations / data export.** Rate-limit definitions exist
   (`apiBulkOperation`, `dataExport`) but are not yet consumed. Auth and public
   surfaces _are_ rate-limited.
3. **Password-reset email requires `SITE_URL`** set in the Convex environment (falls
   back to the production domain) plus a `RESEND_API_KEY`; otherwise the email is
   skipped (no link delivered).
4. **No error-tracking integration** (Sentry) yet — error boundaries log to console.
5. **Test coverage is foundational** (44 tests; security-critical logic covered).
   Broad unit/integration/E2E coverage and coverage thresholds are not yet in place.
6. **Not yet runtime-audited:** Lighthouse/Core Web Vitals, axe-core accessibility,
   and multi-viewport visual QA were not run in this pass (require a live app). The
   codebase already includes skip-link, focus rings, ARIA wiring, and
   `prefers-reduced-motion` support.

## Upgrade / deployment notes

- Package manager is **pnpm**. Clean build: `pnpm install && pnpm build`.
- Set required env vars (see `README.md` → Environment Variables). New this release:
  **`SITE_URL`** (Convex) for reset links and optional **`NEXT_PUBLIC_SITE_URL`** for
  canonical SEO URLs.
- Deploy backend with `pnpm deploy:backend` (Convex), frontend via Vercel.
- A pnpm override pins patched `protobufjs`/`dompurify`/`postcss`/`ws`; keep these on
  any future `next`/`posthog-js`/`convex` bumps until upstreams ship the fixes.

---

## Go / No-Go Recommendation

**Recommendation: 🟡 CONDITIONAL GO** — ship-ready on the security/infra axis; one
product-quality blocker to resolve first.

**Green (resolved & verified):**

- Zero known dependency vulnerabilities; critical auth hole closed.
- Security headers live; auth/rate-limiting/webhook verification sound.
- Build, type-check, and 44 tests pass; CI now gates test + build + audit.
- SEO, health endpoint, error pages, CHANGELOG/LICENSE/docs in place.

**Must resolve before broad GA (blocker):**

- **B1 — Dead-end UI controls (P2-2).** Hide or implement the ~14 no-op buttons
  (CSV import, bulk actions, won/lost reasons, global search). Shipping visible
  controls that do nothing is a credibility risk for a paid CRM.

**Should resolve (not hard blockers, do soon):**

- **B2** — Configure `SITE_URL` + `RESEND_API_KEY` in production and **smoke-test the
  full password-reset email flow** end-to-end (changed in this release).
- **B3** — Run Lighthouse + axe-core on the primary flows; fix any AA contrast/ARIA gaps.
- **B4** — Wire `apiBulkOperation`/`dataExport` rate limits.
- **B5** — Add Sentry (prod-only) for error visibility at launch.

**Verdict:** Infrastructure, security, and release hygiene are **production-ready**.
Resolve **B1** (and ideally B2) and v1.0.0 is a clear **GO**. The git tag `v1.0.0`
is prepared locally and intentionally **not pushed** pending this decision.
