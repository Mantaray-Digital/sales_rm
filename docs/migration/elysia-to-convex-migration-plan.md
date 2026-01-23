# SalesRM Backend Migration: Elysia → Convex
## Complete Feature Parity Migration Plan

**Project:** SalesRM CRM Application  
**Current Stack:** Elysia (Bun) + PostgreSQL (Prisma) + Resend Email + Redis  
**Target Stack:** Convex (Backend-as-a-Service) + Convex Auth + Convex File Storage  
**Current Scale:** ~6,365 lines of TypeScript code across 26 route files  
**Database:** 53 Prisma models with complex relationships and soft deletes  
**Complex Features:** Multi-tenancy, RBAC, scheduled jobs, email sequences, forms, lead management

---

## Executive Summary

### Why Migrate to Convex?

| Current Challenges | Convex Solution |
|-------------------|-----------------|
| Manual server management (Bun runtime) | Fully managed, zero server overhead |
| PostgreSQL maintenance and scaling | Reactive database with auto-scaling |
| Complex Prisma migrations | Schema-as-code with auto-sync |
| Separate email service (Resend) integration | Built-in email/action triggers |
| Cron job scheduling (croner) | Native cron jobs & scheduling |
| Manual Redis caching | Automatic real-time sync, no caching needed |
| File storage complexity | Built-in file storage |
| API deployment complexity | Built-in hosting with edge functions |

### Migration Scope

✅ **In-Scope (Feature Parity):**
- All 53 database models → Convex schema tables
- All REST API endpoints → Convex queries/mutations/actions
- Authentication (JWT) → Convex Auth
- Scheduled jobs → Convex cron jobs
- Email sequences/triggers → Convex actions + external email service
- File uploads → Convex storage
- Multi-tenancy & RBAC → Convex auth + access control
- Real-time features → Automatic (Convex reactive)

⚠️ **Partial Scope:**
- OAuth providers (Google/Microsoft) → Need Convex Auth configuration
- Email delivery → Continue using Resend (or migrate to Convex's email)

