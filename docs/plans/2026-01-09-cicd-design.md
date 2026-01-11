# CI/CD Auto-Deployment Design

**Date**: 2026-01-09

## Overview

Automated CI/CD pipeline using GitHub Actions for checks, with Vercel and Railway native integrations for deployments.

## Architecture

```
PR opened/updated
    ├── GitHub Actions: lint, type-check, tests, build
    ├── Vercel: creates preview deployment (web)
    └── Railway: creates preview deployment (api)
           ↓
    Preview URLs automatically connected:
    - Vercel preview → Railway preview (same PR number)
           ↓
PR merged to main
    ├── GitHub Actions: final checks
    ├── Vercel: deploys to production
    └── Railway: deploys to production
```

## Components

### 1. GitHub Actions CI Workflow

**File**: `.github/workflows/ci.yml`

**Triggers**:
- Pull requests to `main`
- Pushes to `main`

**Jobs**:
| Job | Description | Runs On |
|-----|-------------|---------|
| lint | ESLint checks for web and api | ubuntu-latest |
| type-check | TypeScript compilation | ubuntu-latest |
| test | Jest tests for web and api | ubuntu-latest |
| build | Build verification | ubuntu-latest |

**Optimizations**:
- Node modules caching via `actions/cache`
- Parallel job execution
- Fail-fast enabled

### 2. Vercel Deployment (Native)

**Configuration**: Uses existing Vercel GitHub integration

- **Preview**: Auto-deploys on PR
- **Production**: Auto-deploys on merge to main
- **Environment Variables**: Set in Vercel dashboard

### 3. Railway Deployment (Native)

**Configuration**: PR environments enabled in Railway dashboard

- **Preview**: Auto-creates environment on PR
- **Production**: Auto-deploys on merge to main
- **URL Pattern**: `https://salesrm-api-pr-{PR_NUMBER}.up.railway.app`

### 4. Preview Environment Coordination

**Problem**: Vercel preview needs to connect to Railway preview (not production)

**Solution**: Runtime API URL detection in Next.js

```typescript
// Detect Vercel preview → use Railway preview URL
if (VERCEL_ENV === 'preview' && VERCEL_GIT_PULL_REQUEST_ID) {
  apiUrl = `https://salesrm-api-pr-${PR_NUMBER}.up.railway.app/api/v1`;
}
```

## Files Modified

| File | Change |
|------|--------|
| `.github/workflows/ci.yml` | New - CI workflow |
| `apps/web/src/lib/api-client.ts` | Update - Preview URL detection |

## Branch Protection

Configure in GitHub repository settings:

1. Go to Settings → Branches → Add rule
2. Branch name pattern: `main`
3. Enable:
   - Require a pull request before merging
   - Require status checks to pass before merging
   - Select checks: `lint`, `type-check`, `test`, `build`
   - Require branches to be up to date before merging

## Deployment URLs

| Environment | Web (Vercel) | API (Railway) |
|-------------|--------------|---------------|
| Production | salesrm.vercel.app | salesrm-api-production.up.railway.app |
| PR Preview | salesrm-{hash}-{team}.vercel.app | salesrm-api-pr-{PR_NUMBER}.up.railway.app |

## Testing the Setup

1. Create a test PR with changes to both web and api
2. Verify GitHub Actions runs all checks
3. Verify Vercel creates preview deployment
4. Verify Railway creates PR environment
5. Test that Vercel preview connects to Railway preview
6. Merge PR and verify production deployments
