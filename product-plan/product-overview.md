# SalesRM — Product Overview

## Summary

SalesRM is an affordable, focused CRM designed for small to mid-size sales teams. It combines visual pipeline management with robust client health tracking and a client-facing portal, helping sales reps close deals, maintain strong customer relationships, and keep clients informed—all without the complexity and cost of enterprise solutions.

## Planned Sections

1. **Dashboard** — Central hub showing tasks, pipeline metrics, recent activities, and at-risk clients at a glance.
2. **Contacts & Accounts** — Manage contacts, companies, and their relationships to build your customer database.
3. **Pipeline & Deals** — Visual kanban board for tracking deals through stages with weighted forecasting.
4. **Activities & Tasks** — Log interactions, schedule follow-ups, and never miss a touchpoint with automated reminders.
5. **Client Management** — Post-sale health tracking, touchpoint scheduling, and client-facing portal for updates.
6. **Analytics & Reporting** — Sales dashboards, performance metrics, and projections vs actuals analysis.

## Data Model

**Core Entities:**
- User, Organization, Team
- Contact, Account, Lead Source, Tag
- Deal, Deal Stage, Lost/Won Reason
- Activity, Task, Template, Reminder
- Touchpoint, Health Score
- Feedback, Comment
- Client Portal Update, Portal Access
- Attachment, Email Thread, Notification
- Saved Filter, Import, Audit Log

See `data-model/README.md` for complete entity descriptions and relationships.

## Design System

**Colors:**
- Primary: orange
- Secondary: amber
- Neutral: zinc

**Typography:**
- Heading: Space Grotesk
- Body: Space Grotesk
- Mono: JetBrains Mono

## Implementation Sequence

Build this product in milestones:

1. **Foundation** — Set up design tokens, data model types, routing structure, and application shell
2. **Dashboard** — Central hub with metrics and tasks
3. **Contacts & Accounts** — Customer database management
4. **Pipeline & Deals** — Visual kanban board
5. **Activities & Tasks** — Interaction logging and follow-ups
6. **Analytics & Reporting** — Performance metrics and forecasting

Each milestone has a dedicated instruction document in `product-plan/instructions/incremental/`.
