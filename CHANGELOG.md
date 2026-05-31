# Changelog

All notable changes to SalesRM are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] — 2026-05-31

First production release.

### Features

- Visual sales **pipeline** with drag-and-drop deal stages, close-won/lost flows.
- **Contacts & accounts** management with ownership, tags, and health status.
- **Leads** with stages, temperature/priority, snooze, and activity logging.
- **Activities & tasks** tracking with reminders.
- **Dashboard** and **analytics/reporting** views.
- **Public lead-capture forms** (embeddable on customer sites).
- Multi-tenant, org-scoped data with **RBAC** (Admin / Manager / Rep) and custom roles.
- **Auth**: email/password (Convex Auth, bcrypt), password reset, team invitations.
- **Billing** via Creem (subscription webhooks).
- **PWA** support (installable, offline shell) and PostHog analytics.

### Security

- Patched all known dependency vulnerabilities (42 → 0): Next.js → 16.2.6,
  plus pinned `protobufjs`, `dompurify`, `postcss`, `ws`.
- **Fixed account-takeover**: password-reset tokens are no longer returned to
  the client; reset links are emailed server-side.
- Reset/invite tokens now use a CSPRNG (`crypto.getRandomValues`).
- Server-side password-strength enforcement on signup and reset.
- Added HTTP security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy); public forms remain embeddable.
- Constant-time webhook signature comparison.
- Rate limiting on all auth, invite, and public-form endpoints.

### SEO & Accessibility

- Added `robots.txt`, `sitemap.xml`, OpenGraph/Twitter metadata, and JSON-LD.
- Authenticated routes are `noindex`; fixed middleware redirecting crawler/PWA
  metadata files to the sign-in page.
- Removed viewport zoom lock (WCAG 2.1 SC 1.4.4).

### Operations

- Added `/api/health` liveness/readiness endpoint.
- Added root `not-found` page; production error boundaries in place.

### Known limitations

See `RELEASE_NOTES.md`.

[1.0.0]: https://github.com/mantaray/salesrm/releases/tag/v1.0.0
