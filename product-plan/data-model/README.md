# Data Model

This directory contains the complete data model for SalesRM including entity descriptions, relationships, and TypeScript type definitions.

## Core Entities

### User Management
- **User** — Sales reps, managers, and admins with different permission levels
- **Organization** — Company using SalesRM with settings and branding
- **Team** — Groups of users for manager visibility and data access

### Customer Data
- **Contact** — Individual people (leads, prospects, clients)
- **Account** — Companies or organizations
- **Lead Source** — Tracks origin of contacts and deals
- **Tag** — Labels for organizing and categorizing records

### Sales Pipeline
- **Deal** — Sales opportunities moving through pipeline
- **Deal Stage** — Configurable stages with probabilities
- **Lost/Won Reason** — Categorized close reasons for analysis

### Activities & Tasks
- **Activity** — Logged interactions (calls, meetings, emails, notes)
- **Task** — To-dos and follow-ups with due dates
- **Template** — Reusable templates for recurring tasks
- **Reminder** — Scheduled notifications

### Client Management
- **Touchpoint** — Specialized client check-ins for post-sale management
- **Health Score** — Client health tracking metric (1-5 stars)
- **Feedback** — Customer feedback with priority and status
- **Comment** — Threaded discussions on feedback items

### Client Portal
- **Client Portal Update** — Messages and milestones shared with clients
- **Portal Access** — Client portal invitations and permissions

### System
- **Attachment** — Files uploaded to records
- **Email Thread** — Email conversation tracking
- **Notification** — In-app notifications
- **Saved Filter** — Bookmarked report views
- **Import** — CSV import tracking
- **Audit Log** — Change tracking for accountability

## Key Relationships

- User belongs to Organization and Team
- Contact belongs to Account (optional)
- Account has many Contacts, Deals, Activities, and Touchpoints
- Deal belongs to Contact and Account, has Deal Stage
- Activity and Task link to Contact, Account, and/or Deal
- Touchpoint is specialized Activity for post-sale management
- Health Score tracks Account relationship strength
- Feedback belongs to Contact/Account with Comments
- Portal Access grants Contact access to Account updates

See `types.ts` for complete TypeScript interfaces and `data-model.md` (original) for detailed entity descriptions.

## Implementation Notes

- All entities have `id`, `createdAt`, `updatedAt` fields
- Soft deletes recommended for most entities
- Role-based access: Admin (full access), Manager (team scope), Rep (own records)
- Audit logging required for compliance
- Support for data scoping by team/owner
