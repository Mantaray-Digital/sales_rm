# Milestone 1: Foundation

> **Provide alongside:** `product-overview.md`
> **Prerequisites:** None

---

## About These Instructions

**What you're receiving:**
- Finished UI designs (React components with full styling)
- Data model definitions (TypeScript types and sample data)
- UI/UX specifications (user flows, requirements, screenshots)
- Design system tokens (colors, typography, spacing)
- Test-writing instructions for each section (for TDD approach)

**What you need to build:**
- Backend API endpoints and database schema
- Authentication and authorization
- Data fetching and state management
- Business logic and validation
- Integration of the provided UI components with real data

**Important guidelines:**
- **DO NOT** redesign or restyle the provided components — use them as-is
- **DO** wire up the callback props to your routing and API calls
- **DO** replace sample data with real data from your backend
- **DO** implement proper error handling and loading states
- **DO** implement empty states when no records exist (first-time users, after deletions)
- **DO** use test-driven development — write tests first using `tests.md` instructions
- The components are props-based and ready to integrate — focus on the backend and data layer

---

## Goal

Set up the foundational elements: design tokens, data model types, routing structure, and application shell.

## What to Implement

### 1. Design Tokens

Configure your styling system with these tokens:

- See `product-plan/design-system/tokens.css` for CSS custom properties
- See `product-plan/design-system/tailwind-colors.md` for Tailwind configuration
- See `product-plan/design-system/fonts.md` for Google Fonts setup

**Key Tokens:**
- Primary color: orange (main actions, active states)
- Secondary color: amber (highlights, badges, hover states)
- Neutral color: zinc (backgrounds, text, borders)
- Heading font: Space Grotesk
- Body font: Space Grotesk
- Mono font: JetBrains Mono

### 2. Data Model Types

Create TypeScript interfaces for your core entities:

- See `product-plan/data-model/data-model.md` for entity descriptions
- See `product-plan/data-model/README.md` for relationships overview

**Core Entities to Define:**
- User, Organization, Team
- Contact, Account, Lead Source, Tag
- Deal, Deal Stage, Lost/Won Reason
- Activity, Task, Template, Reminder
- Touchpoint, Health Score
- Feedback, Comment
- Client Portal Update, Portal Access

**Important:**
- All entities should have `id`, `createdAt`, `updatedAt`
- Implement soft deletes (deletedAt) for most entities
- Role-based access control: Admin, Manager, Rep

### 3. Routing Structure

Create routes for each section:

```
/dashboard — Central hub
/contacts — Contacts & Accounts (with tabs)
/pipeline — Pipeline & Deals kanban
/activities — Activities & Tasks (with tabs)
/clients — Client Management (not yet designed)
/analytics — Analytics & Reporting
```

### 4. Application Shell

Copy the shell components from `product-plan/shell/components/` to your project:

- `AppShell.tsx` — Main layout wrapper with floating sidebar
- `MainNav.tsx` — Navigation component with command palette
- `UserMenu.tsx` — User menu with avatar
- `index.ts` — Component exports

**Wire Up Navigation:**

Connect navigation items to your routing:

- Dashboard → `/dashboard`
- Contacts & Accounts → `/contacts` (with live contact count badge)
- Pipeline & Deals → `/pipeline` (with hot deals count badge)
- Activities & Tasks → `/activities` (with overdue tasks count badge)
- Client Management → `/clients` (with at-risk clients count badge)
- Analytics & Reporting → `/analytics`

**Command Palette:**

Implement search functionality:
- ⌘K keyboard shortcut
- Search across contacts, accounts, and deals
- Show results with entity type and key information
- Navigate to entity detail on selection

**User Menu:**

The user menu expects:
- User name from authenticated session
- Avatar URL (or show initials if no photo)
- Role badge (Admin/Manager/Rep)
- Logout callback

**Collapsible Sidebar:**
- Expanded: 240px width, shows icons + labels + badges
- Collapsed: 72px width, shows icons + badges only
- Toggle button at top
- Persist state in localStorage
- Smooth 200ms transition

**Activity Badges:**
- Contacts & Accounts: total contact count
- Pipeline & Deals: hot deals (high priority + closing soon)
- Activities & Tasks: overdue tasks count
- Client Management: at-risk clients (health score ≤ 2)

## Files to Reference

- `product-plan/design-system/` — Design tokens
- `product-plan/data-model/` — Type definitions and relationships
- `product-plan/shell/README.md` — Shell design intent (to be created)
- `product-plan/shell/components/` — Shell React components

## Done When

- [ ] Design tokens configured (colors, fonts loaded)
- [ ] Data model types defined for all core entities
- [ ] Routes exist for all sections (can be placeholder pages)
- [ ] Shell renders with floating sidebar design
- [ ] Navigation links to correct routes
- [ ] Command palette opens on ⌘K
- [ ] User menu shows authenticated user info
- [ ] Sidebar can be collapsed/expanded
- [ ] Badge counts display on navigation items
- [ ] Responsive behavior works (mobile/tablet/desktop)
- [ ] Light and dark mode both work correctly
