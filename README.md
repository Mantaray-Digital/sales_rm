# SalesRM.

An affordable, focused CRM designed for small to mid-size sales teams. Visual pipeline management, client health tracking, and sales analytics.

## Tech Stack

- **Frontend:** Next.js 14+ (App Router), React, TypeScript, Tailwind CSS
- **Backend:** NestJS, TypeScript
- **Database:** PostgreSQL 16 with Prisma ORM
- **Cache/Queue:** Redis
- **Auth:** NextAuth.js v5 (email/password + Google + Microsoft OAuth)

## Project Structure

```
salesrm-app/
├── apps/
│   ├── web/          # Next.js frontend
│   └── api/          # NestJS backend
├── packages/
│   └── shared/       # Shared TypeScript types
└── docker/           # Docker configuration
```

## Getting Started

### Prerequisites

- Node.js 20+ and npm 10+
- Docker and Docker Compose (for PostgreSQL and Redis)

### Installation

1. **Clone and install dependencies:**

```bash
cd salesrm-app
npm install
```

2. **Start PostgreSQL and Redis:**

```bash
docker-compose up -d
```

3. **Run database migrations:**

```bash
cd apps/api
npx prisma migrate dev --name init
```

4. **Start development servers:**

In separate terminals:

```bash
# Terminal 1: Start API
npm run dev:api

# Terminal 2: Start Web
npm run dev:web
```

Or use concurrently (from root):

```bash
npm run dev
```

5. **Open the app:**

- Frontend: http://localhost:3000
- API: http://localhost:3001

## Available Scripts

From root directory:

- `npm run dev` - Start both web and API in development mode
- `npm run dev:web` - Start Next.js frontend only
- `npm run dev:api` - Start NestJS backend only
- `npm run build` - Build all workspaces
- `npm run test` - Run tests in all workspaces
- `npm run lint` - Lint all workspaces

## Database Management

### Prisma Commands

```bash
cd apps/api

# Generate Prisma Client
npx prisma generate

# Create a migration
npx prisma migrate dev --name migration_name

# Apply migrations
npx prisma migrate deploy

# Open Prisma Studio (database GUI)
npx prisma studio

# Reset database (DEV ONLY!)
npx prisma migrate reset
```

## Environment Variables

### API (.env in apps/api/)

- `DATABASE_URL` - PostgreSQL connection string
- `DIRECT_URL` - PostgreSQL direct connection string (for migrations)
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - Secret for JWT tokens
- `JWT_REFRESH_SECRET` - Secret for JWT refresh tokens
- `JWT_EXPIRATION` - JWT token expiration time (default: 15m)
- `JWT_REFRESH_EXPIRATION` - JWT refresh token expiration time (default: 7d)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` - Google OAuth
- `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` - Microsoft OAuth
- `RESEND_API_KEY` - Resend API key for sending emails
- `RESEND_FROM_EMAIL` - From email address for password reset emails (default: noreply@email.mantaray.digital)
- `WEB_URL` - Frontend URL for password reset links (default: http://localhost:3000)

### Web (.env.local in apps/web/)

- `NEXT_PUBLIC_API_URL` - API base URL
- `NEXTAUTH_URL` - NextAuth base URL
- `NEXTAUTH_SECRET` - NextAuth secret
- OAuth credentials (must match API)

## Docker Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f postgres
docker-compose logs -f redis

# Restart services
docker-compose restart

# Remove volumes (WARNING: deletes data)
docker-compose down -v
```

## Features (Planned)

- ✅ Foundation setup
- ⏳ Authentication (email/password, Google, Microsoft)
- ⏳ Dashboard with metrics
- ⏳ Contacts & Accounts management
- ⏳ Visual pipeline (kanban board)
- ⏳ Activities & Tasks tracking
- ⏳ Analytics & Reporting
- ⏳ Client health tracking
- ⏳ Background jobs (reminders, health scores)

## License

MIT
