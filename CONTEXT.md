# SalesRM - Development Context

## Project Overview
Building a complete CRM application (SalesRM) following a one-shot implementation approach from pre-built design specifications located in `/Users/aafify/Mantaray/projects/salesrm/product-plan/`.

**Project Location:** `/Users/aafify/Mantaray/projects/salesrm-app/`

## Current Status: Milestone 1 Complete ✅ + Dashboard Module In Progress 🚧

### What's Been Built

#### Infrastructure
- **Monorepo Structure:** npm workspaces with `apps/web`, `apps/api`, `packages/shared`
- **Database:** PostgreSQL 16 (port 54321) + Redis 7 (port 63791) via Docker Compose
- **Prisma Schema:** Complete with all 29 entities (Organization, User, Contact, Account, Deal, etc.)
- **Migrations:** Applied successfully, database tables created

#### Frontend (Next.js)
- **Framework:** Next.js 14 with App Router
- **Styling:** Tailwind CSS v4 with custom SalesRM theme
  - Colors: orange/amber/zinc palette
  - Fonts: Space Grotesk (sans), JetBrains Mono (mono)
- **Auth:** NextAuth.js v5 configured (middleware simplified for now)
- **UI Components:** All copied from product-plan
  - Shell: AppShell, MainNav, UserMenu
  - Sections: Dashboard, ContactsAccounts, PipelineDeals, ActivitiesTasks, AnalyticsReporting
- **Running on:** http://localhost:3000

#### Backend (NestJS)
- **Framework:** NestJS with TypeScript
- **ORM:** Prisma v5.22.0 (downgraded from v7 to avoid adapter issues)
- **Auth Module:** Complete with:
  - `POST /api/v1/auth/register` - Creates organization + admin user
  - `POST /api/v1/auth/login` - Email/password authentication
  - `POST /api/v1/auth/refresh` - Refresh access tokens
  - JWT Strategy with Passport
  - RBAC guards (Admin, Manager, Rep)
  - Password hashing with bcrypt (cost 12)
- **Global Config:**
  - Validation pipe (whitelist, transform)
  - CORS enabled for http://localhost:3000
  - API prefix: `api/v1`
- **Dashboard Module:** In progress (has TypeScript errors to fix)
- **Soft Delete Middleware:** Implemented in Prisma service
  - Auto-excludes soft-deleted records from queries
  - Converts delete operations to updates (sets deletedAt)
- **Running on:** http://localhost:3002/api/v1

#### Git Repository
- Initialized with comprehensive .gitignore
- Initial commit created following conventional commits
- 79 files committed
- Ready to push to remote (awaiting remote URL)

## Tech Stack Details

### Dependencies Installed
```json
{
  "frontend": {
    "next": "16.1.1",
    "react": "19.x",
    "next-auth": "beta",
    "@prisma/client": "5.22.0",
    "bcryptjs": "latest",
    "tailwindcss": "4.x"
  },
  "backend": {
    "@nestjs/core": "latest",
    "@nestjs/jwt": "latest",
    "@nestjs/passport": "latest",
    "prisma": "5.22.0",
    "@prisma/client": "5.22.0",
    "passport-jwt": "latest",
    "bcryptjs": "latest",
    "class-validator": "latest",
    "class-transformer": "latest"
  }
}
```

### Key Configuration Files

**Database Connection (apps/api/.env):**
```env
DATABASE_URL="postgresql://salesrm:salesrm_dev_password@localhost:54321/salesrm_dev?schema=public"
REDIS_URL="redis://localhost:63791"
JWT_SECRET="dev-jwt-secret-change-in-production-use-strong-random-string"
JWT_REFRESH_SECRET="dev-jwt-refresh-secret-change-in-production-use-strong-random-string"
JWT_EXPIRATION="15m"
JWT_REFRESH_EXPIRATION="7d"
PORT="3002"
API_PREFIX="api/v1"
CORS_ORIGIN="http://localhost:3000"
```

**Frontend Config (apps/web/.env.local):**
```env
NEXT_PUBLIC_API_URL="http://localhost:3002/api/v1"
DATABASE_URL="postgresql://salesrm:salesrm_dev_password@localhost:54321/salesrm_dev?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="dev-nextauth-secret-change-in-production-use-strong-random-string"
```

### Port Configuration
- **PostgreSQL:** 54321 (mapped from 5432, due to conflicts)
- **Redis:** 63791 (mapped from 6379, due to conflicts)
- **Next.js:** 3000
- **NestJS API:** 3002 (changed from 3001)

## Architecture Decisions

### Multi-Tenancy
- All data isolated by `organizationId`
- First registered user becomes ADMIN
- Role-based data scoping:
  - ADMIN: See all org data
  - MANAGER: See own + team data
  - REP: See only own data

### Authentication Flow
1. Register creates Organization + User (ADMIN role)
2. Login returns JWT access token (15min) + refresh token (7 days)
3. JWT contains: userId, organizationId, role
4. All API endpoints protected by JWT auth guard

### Database Schema Highlights
- **29 entities:** Organization, User, OAuthProvider, Team, Contact, Account, Deal, DealStage, Activity, Task, etc.
- **Soft deletes:** All entities have `deletedAt` timestamp
- **Composite indexes:** On `(organizationId, deletedAt)` for performance
- **UUIDs:** Primary keys for all entities
- **Enums:** Role, ContactStatus, DealStatus, Temperature, Priority, etc.

## File Structure

```
salesrm-app/
├── apps/
│   ├── api/                          # NestJS backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # Database schema
│   │   │   └── migrations/           # Migration files
│   │   ├── src/
│   │   │   ├── auth/                 # Auth module (COMPLETE)
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.module.ts
│   │   │   │   ├── dto/              # Login, Register DTOs
│   │   │   │   ├── guards/           # JWT, Roles guards
│   │   │   │   ├── strategies/       # JWT strategy
│   │   │   │   └── decorators/       # CurrentUser, Roles
│   │   │   ├── prisma/               # Prisma module
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   └── .env                      # Backend env vars
│   └── web/                          # Next.js frontend
│       ├── src/
│       │   ├── app/                  # App Router
│       │   │   ├── layout.tsx
│       │   │   ├── page.tsx
│       │   │   ├── globals.css
│       │   │   └── api/auth/[...nextauth]/route.ts
│       │   ├── components/           # UI components
│       │   │   ├── shell/            # AppShell, MainNav, UserMenu
│       │   │   └── sections/         # All section components
│       │   ├── lib/
│       │   │   ├── prisma.ts
│       │   │   └── auth-helpers.ts
│       │   ├── auth.ts
│       │   ├── auth.config.ts
│       │   ├── middleware.ts
│       │   └── types/next-auth.d.ts
│       ├── prisma/
│       │   └── schema.prisma         # Symlink to api schema
│       └── .env.local                # Frontend env vars
├── docker-compose.yml
├── package.json                      # Root workspace config
└── README.md

```

## Running the Application

### Start Services
```bash
# Terminal 1: Start Docker services
cd /Users/aafify/Mantaray/projects/salesrm-app
docker-compose up -d

# Terminal 2: Start API (NestJS)
cd /Users/aafify/Mantaray/projects/salesrm-app/apps/api
npm run start:dev
# Server: http://localhost:3001/api/v1

# Terminal 3: Start Web (Next.js)
cd /Users/aafify/Mantaray/projects/salesrm-app/apps/web
npm run dev
# Server: http://localhost:3000
```

### Useful Commands
```bash
# Prisma commands (run from root)
cd /Users/aafify/Mantaray/projects/salesrm-app
npx prisma generate --schema=./apps/api/prisma/schema.prisma
npx prisma migrate dev --schema=./apps/api/prisma/schema.prisma
npx prisma studio --schema=./apps/api/prisma/schema.prisma

# Install dependencies
npm install  # Root (installs all workspaces)

# View Docker logs
docker-compose logs -f postgres
docker-compose logs -f redis
```

## Known Issues & Workarounds

### Prisma v7 Issue
- **Problem:** Prisma v7 requires adapter for client engine type
- **Solution:** Downgraded to v5.22.0
- **Generate from root:** `npx prisma generate --schema=./apps/api/prisma/schema.prisma`

### Port Conflicts
- Default PostgreSQL (5432) and Redis (6379) were already in use
- **Solution:** Using 54321 for PostgreSQL, 63791 for Redis

### Monorepo Prisma Setup
- Prisma client generated to root `node_modules/@prisma/client`
- Both apps/api and apps/web use the same generated client
- apps/web has symlink to api schema: `apps/web/prisma/schema.prisma -> ../../api/prisma/schema.prisma`

## Next Steps (Milestone 2: Core Entities)

### Pending Implementation
1. **Users Module** - CRUD for users within organization
2. **Organizations Module** - Organization settings and management
3. **Contacts Module** - Contact management with RBAC
4. **Accounts Module** - Account management with health scores
5. **Deals Module** - Pipeline management with stages
6. **Data Scoping Middleware** - Prisma middleware for auto-filtering by organizationId

### Frontend Pages to Build
1. Authentication pages (`/auth/signin`, `/auth/signup`)
2. Dashboard (`/dashboard`)
3. Contacts & Accounts (`/contacts`, `/accounts`)
4. Pipeline (`/pipeline`)
5. Activities & Tasks (`/activities`, `/tasks`)
6. Analytics (`/analytics`)

## Important Context for Claude

When continuing this work in a new session, mention:

1. **Project Type:** "This is the SalesRM CRM project, a monorepo with Next.js + NestJS"
2. **Current Milestone:** "We completed Milestone 1 (Foundation) and ready for Milestone 2 (Core Entities)"
3. **Reference Plan:** "The implementation plan is in `/Users/aafify/.claude/plans/atomic-forging-lecun.md`"
4. **Product Specs:** "All UI components and specs are in `/Users/aafify/Mantaray/projects/salesrm/product-plan/`"
5. **Key Decision:** "Using PostgreSQL with Prisma v5.22.0 (not v7), multi-tenant with organizationId isolation"

## Testing the Current Setup

```bash
# Test API health
curl http://localhost:3001/api/v1

# Test registration
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@salesrm.com",
    "password": "password123",
    "name": "Admin User",
    "organizationName": "Test Org"
  }'

# Test login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@salesrm.com",
    "password": "password123"
  }'
```

## Deployment Configuration

### Environments Overview

| Environment | Frontend URL | Convex Deployment |
|-------------|--------------|-------------------|
| **Local** | http://localhost:3002 | `accomplished-wolverine-912` (dev) |
| **Preview/Dev** | https://dev-salesrm.mantaraydigitalsolutions.com | `accomplished-wolverine-912` (dev) |
| **Production** | https://salesrm.mantaray.digital | `chatty-panther-379` (prod) |

### Convex Deployments

| Environment | Deployment Name | URL | Dashboard |
|-------------|-----------------|-----|-----------|
| **Development** | `accomplished-wolverine-912` | https://accomplished-wolverine-912.convex.cloud | [Dashboard](https://dashboard.convex.dev/d/accomplished-wolverine-912) |
| **Production** | `chatty-panther-379` | https://chatty-panther-379.convex.cloud | [Dashboard](https://dashboard.convex.dev/d/chatty-panther-379) |

### Deploy Commands

```bash
cd apps/web

# Local development
npx convex dev          # Convex dev server (watches for changes)
npm run dev             # Next.js dev server

# Deploy to Preview/Dev
npx convex dev --once   # Sync Convex functions to dev
npx vercel              # Deploy frontend to preview

# Deploy to Production  
npx convex deploy       # Deploy Convex functions to prod
npx vercel --prod       # Deploy frontend to production
```

### Vercel Environment Variables

See `apps/web/DEPLOYMENT.md` for full configuration details.

---

**Last Updated:** January 23, 2026
**Status:** Tasks system complete, deployed to production
**Production URL:** https://salesrm.mantaray.digital
**Dev URL:** https://dev-salesrm.mantaraydigitalsolutions.com
