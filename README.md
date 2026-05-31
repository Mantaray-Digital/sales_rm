# SalesRm.

CRM for small to mid-size sales teams. Visual pipeline management, client health tracking, and sales analytics.

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS v4
- **Backend**: Convex (serverless functions, real-time database)
- **Auth**: Convex Auth (email/password)
- **Analytics**: PostHog
- **Billing**: Creem

## Getting Started

```bash
pnpm install                 # package manager is pnpm (see packageManager field)
cp .env.example .env.local   # then fill in NEXT_PUBLIC_CONVEX_URL
pnpm dev                     # runs Next.js (Turbopack) + Convex in parallel
```

Open [http://localhost:3000](http://localhost:3000).

> First run: `pnpm dev:backend` (or `npx convex dev`) provisions the local
> Convex deployment and prints the `NEXT_PUBLIC_CONVEX_URL` to put in `.env.local`.

## Scripts

| Command               | Description                              |
| --------------------- | ---------------------------------------- |
| `pnpm dev`            | Next.js + Convex in parallel (Turbopack) |
| `pnpm dev:frontend`   | Next.js dev server only                  |
| `pnpm dev:backend`    | Convex dev server only                   |
| `pnpm build`          | Production build (`next build`)          |
| `pnpm start`          | Serve the production build               |
| `pnpm lint`           | ESLint                                   |
| `pnpm type-check`     | TypeScript check (`tsc --noEmit`)        |
| `pnpm test`           | Vitest (single run)                      |
| `pnpm test:coverage`  | Vitest with coverage                     |
| `pnpm deploy:backend` | Deploy Convex functions to production    |

## Environment Variables

Copy `.env.example` → `.env.local`. Frontend vars live in `.env.local`; backend
secrets are set in the **Convex dashboard** under Environment Variables.

| Variable                                 | Where                 | Required  | Description                                                   |
| ---------------------------------------- | --------------------- | --------- | ------------------------------------------------------------- |
| `NEXT_PUBLIC_CONVEX_URL`                 | `.env.local`          | ✅        | Convex deployment URL                                         |
| `SITE_URL`                               | Convex                | ✅ (prod) | App base URL for password-reset email links                   |
| `NEXT_PUBLIC_SITE_URL`                   | `.env.local` / Vercel | ⬜        | Canonical site URL for SEO/metadata (defaults to prod domain) |
| `RESEND_API_KEY`                         | Convex                | ⬜        | Transactional email (password reset, invites)                 |
| `RESEND_FROM_EMAIL`                      | Convex                | ⬜        | From address for emails                                       |
| `CREEM_API_KEY` / `CREEM_WEBHOOK_SECRET` | Convex                | ⬜        | Billing (subscriptions)                                       |
| `NEXT_PUBLIC_CREEM_PRO_PRODUCT_ID`       | `.env.local` / Vercel | ⬜        | Creem product id for the Pro plan                             |

## Deployment

- **Frontend** → Vercel (`vercel.json`: framework `nextjs`, install `pnpm install`).
- **Backend** → Convex Cloud via `pnpm deploy:backend` (`convex deploy`).
- A clean production build runs `pnpm install && pnpm build`. CI
  (`.github/workflows/ci.yml`) runs install → type-check → lint → test → build →
  security audit on PRs to `main`.
- Health check: `GET /api/health` (liveness/readiness).

## Project Structure

```
salesrm/
├── convex/          # Backend — Convex functions + schema
├── src/
│   ├── app/         # Next.js App Router
│   ├── components/  # UI components
│   ├── hooks/       # Convex data hooks
│   ├── lib/         # Utilities
│   ├── providers/   # Context providers
│   └── types/       # TypeScript types
├── public/          # Static assets
└── e2e/             # Playwright E2E tests
```

## Deployments

| Environment | Frontend                 | Convex             |
| ----------- | ------------------------ | ------------------ |
| Local       | localhost:3000           | convex dev         |
| Production  | salesrm.mantaray.digital | chatty-panther-379 |
