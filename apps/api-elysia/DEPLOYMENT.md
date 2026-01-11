# API Elysia Deployment

## Production URLs

- **API Base URL**: https://api-elysia-black.vercel.app
- **API Endpoint**: https://api-elysia-black.vercel.app/api/v1
- **Swagger Docs**: https://api-elysia-black.vercel.app/api/docs

## Vercel Project

- **Project**: mantaraydigitals-projects/api-elysia
- **Branch**: 002-elysia-migration

## Environment Variables Required

- `DATABASE_URL` - PostgreSQL connection string (use Supabase pooler with `?pgbouncer=true`)
- `DIRECT_URL` - Direct PostgreSQL connection for migrations
- `JWT_SECRET` - Secret for JWT access tokens
- `JWT_REFRESH_SECRET` - Secret for JWT refresh tokens

## API Structure

All endpoints are prefixed with `/api/v1`

### Public Endpoints (no auth required)
- `GET /health` - Health check
- `POST /auth/register` - Register new organization
- `POST /auth/login` - Login
- `POST /auth/refresh` - Refresh tokens
- `GET /invitations/:token` - Get invitation details
- `POST /invitations/:token/accept` - Accept invitation

### Protected Endpoints (require Bearer token)
- `GET /auth/me` - Current user info
- `GET /contacts` - List contacts
- `GET /deals` - List deals
- `GET /accounts` - List accounts
- `GET /tasks` - List tasks
- `GET /activities` - List activities
- `GET /dashboard/stats` - Dashboard statistics
- ... and many more (see Swagger docs)

## Deployment Commands

```bash
# Deploy to production
npx vercel --prod

# Check logs
npx vercel logs api-elysia-black.vercel.app

# List deployments
npx vercel list
```
