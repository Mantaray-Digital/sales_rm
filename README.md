# SalesRM.

CRM for small to mid-size sales teams. Visual pipeline management, client health tracking, and sales analytics.

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS v4
- **Backend**: Convex (serverless functions, real-time database)
- **Auth**: Convex Auth (email/password)
- **Analytics**: PostHog
- **Billing**: Creem

## Getting Started

```bash
npm install
npm run dev          # Next.js with Turbopack
npx convex dev       # Convex dev server (separate terminal)
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Next.js dev server (Turbopack) |
| `npm run dev:convex` | Convex dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript check |
| `npm run test` | Vitest |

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

| Environment | Frontend | Convex |
|-------------|----------|--------|
| Local | localhost:3000 | convex dev |
| Production | salesrm.mantaray.digital | chatty-panther-379 |
