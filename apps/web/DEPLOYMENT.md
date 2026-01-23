# Deployment Configuration

## Environments

| Environment | Frontend URL | Convex Deployment | Convex URL |
|-------------|--------------|-------------------|------------|
| **Local** | http://localhost:3002 | `accomplished-wolverine-912` | https://accomplished-wolverine-912.convex.cloud |
| **Preview/Dev** | https://dev-salesrm.mantaraydigitalsolutions.com | `accomplished-wolverine-912` | https://accomplished-wolverine-912.convex.cloud |
| **Production** | https://salesrm.mantaray.digital | `chatty-panther-379` | https://chatty-panther-379.convex.cloud |

## Convex Deployments

### Development
- **Deployment Name:** `accomplished-wolverine-912`
- **Dashboard:** https://dashboard.convex.dev/d/accomplished-wolverine-912
- **URL:** https://accomplished-wolverine-912.convex.cloud
- **Team:** ahmed-afify-ee6fc
- **Project:** salesrm-113be

### Production
- **Deployment Name:** `chatty-panther-379`
- **Dashboard:** https://dashboard.convex.dev/d/chatty-panther-379
- **URL:** https://chatty-panther-379.convex.cloud

## Vercel Configuration

### Environment Variables

**Production (`salesrm.mantaray.digital`):**
```
NEXT_PUBLIC_CONVEX_URL=https://chatty-panther-379.convex.cloud
NEXTAUTH_URL=https://salesrm.mantaray.digital
NEXTAUTH_SECRET=<encrypted>
DATABASE_URL=<encrypted>
```

**Preview/Development (`dev-salesrm.mantaraydigitalsolutions.com`):**
```
NEXT_PUBLIC_CONVEX_URL=https://accomplished-wolverine-912.convex.cloud
NEXTAUTH_URL=https://dev-salesrm.mantaraydigitalsolutions.com
NEXTAUTH_SECRET=<encrypted>
```

## Deploy Commands

### Local Development
```bash
cd apps/web

# Start Convex dev server (watches for changes)
npx convex dev

# Start Next.js dev server
npm run dev
```

### Deploy to Preview/Dev
```bash
cd apps/web

# Deploy Convex functions to dev
npx convex dev --once

# Deploy frontend to Vercel preview
npx vercel
```

### Deploy to Production
```bash
cd apps/web

# Deploy Convex functions to production
npx convex deploy

# Deploy frontend to Vercel production
npx vercel --prod
```

## Convex Environment Variables

To set environment variables in Convex:

```bash
# Development
npx convex env set SITE_URL https://dev-salesrm.mantaraydigitalsolutions.com

# Production
npx convex env set SITE_URL https://salesrm.mantaray.digital --prod
```

## Troubleshooting

### Wrong Convex deployment connected
If the frontend is connecting to the wrong Convex deployment, check:
1. Vercel environment variables: `npx vercel env ls`
2. Local `.env.local` file for `NEXT_PUBLIC_CONVEX_URL`

### Convex functions not updated
Run the appropriate deploy command:
- Dev: `npx convex dev --once`
- Prod: `npx convex deploy`

### Schema validation errors
If you see schema validation errors during deploy, you may need to run a migration first. Check `convex/seed.ts` for migration functions.
