# SalesRM Comprehensive Documentation

SalesRM is a high-performance, affordable, and focused CRM application designed specifically for small to mid-size sales teams. It provides a visual pipeline management interface combined with robust client health tracking and actionable analytics to help sales representatives close more deals and maintain lasting customer relationships.

## Table of Contents

- [Project Overview](#project-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Background Jobs](#background-jobs)
- [Frontend Features](#frontend-features)
- [Design System](#design-system)
- [Role-Based Access Control (RBAC)](#role-based-access-control-rbac)
- [Environment Variables](#environment-variables)
- [Roadmap](#roadmap)
- [Potential Improvements](#potential-improvements)

---

## Project Overview

SalesRM addresses the needs of growing sales teams by providing a streamlined experience that avoids the complexity of enterprise CRMs. Its core philosophy centers on visibility, multi-tenancy, and data-driven sales processes.

**Key Objectives:**
- Visualized sales pipeline using Kanban-style boards.
- Multi-tenant architecture ensuring strict data isolation between organizations.
- Granular permission system for teams of varying sizes.
- Automated task management and activity logging.
- Real-time performance and pipeline health metrics.

---

## Tech Stack

The application leverages a modern, full-stack TypeScript environment optimized for performance and developer productivity.

- **Frontend:** Next.js 16.1.1 (App Router), React 19, TypeScript, Tailwind CSS v4.
- **Backend:** Elysia (Bun runtime) providing high-performance API services.
- **Database:** PostgreSQL 16 managed via Prisma ORM v5.22.0.
- **Cache:** Redis 7 for session management and quick data access.
- **Authentication:** NextAuth.js v5 on the web layer with a custom JWT-based authentication system for the API.
- **Infrastructure:** Vercel for frontend hosting and Railway for backend services.

---

## Project Structure

The project follows a monorepo architecture using npm workspaces.

```text
salesrm/
├── apps/
│   ├── web/                    # Next.js frontend (port 3000)
│   │   ├── src/
│   │   │   ├── app/           # App Router pages and layouts
│   │   │   ├── components/    # Modular UI and section components
│   │   │   ├── hooks/         # Domain-specific React hooks
│   │   │   └── lib/           # Shared utilities and API clients
│   │   └── prisma/            # Frontend database client configuration
│   ├── api-elysia/             # Elysia API (port 3001)
│   │   ├── src/
│   │   │   ├── auth/          # Authentication and Authorization logic
│   │   │   ├── contacts/      # Contact management modules
│   │   │   ├── accounts/      # Account management modules
│   │   │   ├── deals/         # Deal and Pipeline management
│   │   │   ├── dashboard/     # Statistical aggregation services
│   │   │   ├── roles/         # Granular RBAC implementation
│   │   │   ├── jobs/          # Background scheduler and cron tasks
│   │   │   └── notifications/ # System-wide notification service
│   │   └── prisma/
│   │       └── schema.prisma  # Central database schema
│   └── api-deprecated/         # Legacy NestJS implementation
├── docs/                       # Project documentation
├── product-plan/               # Product specifications and requirements
└── e2e/                        # Playwright end-to-end testing suite
```

---

## Database Schema

The database consists of over 40 models designed to handle complex CRM workflows, multi-tenancy, and automation.

### Core Architecture
- **Organization:** The primary tenant entity. All data is scoped to an `organizationId`. Supports multiple plans (FREE, PRO, ENTERPRISE).
- **User:** Represents individuals within an organization. Supports roles (ADMIN, MANAGER, REP) and custom role assignments.
- **Team:** Hierarchical grouping of users under a manager for data scoping and collaboration.

### Sales & Customer Data
- **Contact:** Individual people with status tracking (LEAD, PROSPECT, CLIENT, INACTIVE).
- **Account:** Companies associated with contacts, featuring health scores for proactive management.
- **Deal:** Sales opportunities tracked through various stages. Includes metrics like weighted value and probability.
- **DealStage:** Customizable pipeline stages (e.g., Discovery, Proposal, Negotiation).

### Activity & Task Management
- **Activity:** Logs of all interactions (CALL, EMAIL, MEETING, NOTE).
- **Task:** Action items with priorities, due dates, and escalation levels.
- **Reminder:** Scheduled alerts for upcoming tasks or deal follow-ups.

### Automation & Systems
- **Playbook:** Structured sales processes with defined stages and steps.
- **TriggerRule:** Event-based or time-based automation triggers.
- **Notification:** Real-time and persistent alerts for system events.
- **AuditLog:** Detailed tracking of all data modifications for compliance.

---

## API Reference

The API is served via Elysia at `http://localhost:3001/api/v1`. All requests must include a valid JWT in the Authorization header except for public authentication endpoints.

### Authentication Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/auth/register` | Create a new organization and admin user. |
| POST | `/auth/login` | Authenticate and receive JWT access/refresh tokens. |
| POST | `/auth/refresh` | Obtain a new access token using a refresh token. |
| GET | `/auth/me` | Retrieve the currently authenticated user's profile. |
| POST | `/auth/forgot-password` | Initiate the password recovery process. |

### Contacts Management

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/contacts` | List contacts with filtering and pagination. |
| GET | `/contacts/:id` | Retrieve detailed contact information including deals. |
| POST | `/contacts` | Create a new contact. |
| PATCH | `/contacts/:id` | Update an existing contact. |
| DELETE | `/contacts/:id` | Soft delete a contact. |

### Deals & Pipeline

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/deals/pipeline` | Retrieve deals formatted for the Kanban view. |
| POST | `/deals` | Create a new sales opportunity. |
| PATCH | `/deals/:id/move` | Update a deal's stage in the pipeline. |
| POST | `/deals/:id/close` | Mark a deal as WON or LOST with a required reason. |

### Dashboard & Analytics

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/dashboard/stats` | Comprehensive metrics for the current organization. |
| GET | `/dashboard/pipeline` | Aggregate data for pipeline health visualization. |

---

## Background Jobs

The application uses `Croner` for scheduling background maintenance and automated workflows.

- **Hourly Tasks:**
  - Process task escalations for overdue items.
  - Send notifications for tasks that have recently become overdue.
  - Evaluate time-based `TriggerRules`.
  - Clean up expired or processed snooze records.
- **Daily Tasks (8:00 AM):**
  - Send "Due Soon" digest emails to sales representatives.
  - Recalculate Account health scores based on recent activity.

---

## Frontend Features

### Marketing & Onboarding
- **Landing Page:** Professional hero section, feature highlights, and pricing tiers.
- **Authentication Flow:** Secure registration and multi-step password recovery.

### Sales Operations
- **Interactive Pipeline:** Drag-and-drop Kanban board for seamless deal management.
- **Unified Tables:** High-performance tables for Contacts and Accounts with advanced filtering, search, and bulk actions.
- **Detail Drawers:** Context-rich side panels for viewing contact and account details without losing navigation context.
- **Activity Feed:** Real-time log of team interactions and automated system updates.

### Reporting
- **Funnel Visualization:** Visual representation of conversion rates between deal stages.
- **Performance Metrics:** Cards displaying Win Rate, Revenue Progress, and Stalled Deal alerts.

---

## Design System

SalesRM employs a high-contrast, modern design system built on Tailwind CSS v4.

- **Color Palette:**
  - Primary: `orange` (representing energy and action)
  - Secondary: `amber` (representing warmth and focus)
  - Neutral: `zinc` (providing a clean, professional base)
- **Typography:**
  - Sans-serif: `Space Grotesk` (for a modern, approachable feel)
  - Monospace: `JetBrains Mono` (for technical data and code)
- **Theme Support:** Native light and dark mode implementations with system-preference detection.

---

## Role-Based Access Control (RBAC)

SalesRM features a robust permission system that supports both predefined and custom roles.

### Predefined Roles
- **ADMIN:** Complete control over the organization, including billing, user management, and system settings.
- **MANAGER:** Access to their own data and all data belonging to members of teams they manage.
- **REP:** Access strictly limited to records they own.

### Granular Permissions
Permissions are defined by an action (e.g., `contacts:write`) and a scope (`OWN`, `TEAM`, `ALL`).

**Example Scope Enforcement:**
```typescript
if (role === 'REP') {
  whereClause.ownerId = userId;
} else if (role === 'MANAGER') {
  whereClause.ownerId = { in: teamMemberIds };
}
```

---

## Environment Variables

### API (.env)
- `DATABASE_URL`: Connection string for PostgreSQL.
- `REDIS_URL`: Connection string for the Redis cache.
- `JWT_SECRET`: Secret key for signing access tokens.
- `JWT_REFRESH_SECRET`: Secret key for signing refresh tokens.
- `RESEND_API_KEY`: API key for the Resend email service.
- `PORT`: Port on which the Elysia server runs (default: 3001).

### Web (.env.local)
- `NEXT_PUBLIC_API_URL`: The URL of the backend API.
- `NEXTAUTH_SECRET`: Secret key used by NextAuth.js.
- `NEXTAUTH_URL`: Canonical URL of the frontend application.

---

## Roadmap

Upcoming milestones for the SalesRM platform include:

1. **Client Portal:** Secure access for customers to view project status and share feedback.
2. **Advanced Forecasting:** AI-driven revenue predictions based on historical pipeline data.
3. **Communication Sync:** Native integration with Gmail and Outlook for automated activity logging.
4. **Mobile Application:** Dedicated iOS and Android apps for sales reps on the go.
5. **Workflow Builder:** A visual interface for creating complex automation rules and playbooks.

---

## Potential Improvements

- **Full-Text Search:** Implementation of Elasticsearch or PostgreSQL FTS for lightning-fast global search.
- **WebSocket Integration:** Transition from polling to WebSockets for instantaneous notification delivery.
- **File Management:** Integration with S3-compatible storage for deal and contact attachments.
- **Multi-Language Support:** Internationalization (i18n) for global sales teams.
- **Audit Completion:** Exhaustive audit trail coverage for all configuration changes and user logins.
