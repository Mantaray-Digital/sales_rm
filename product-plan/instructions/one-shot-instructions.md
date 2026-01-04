# SalesRM — Complete Implementation Instructions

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

## Test-Driven Development

Each section includes a `tests.md` file with detailed test-writing instructions. These are **framework-agnostic** — adapt them to your testing setup (Jest, Vitest, Playwright, Cypress, RSpec, Minitest, PHPUnit, etc.).

**For each section:**
1. Read `product-plan/sections/[section-id]/tests.md`
2. Write failing tests for key user flows (success and failure paths)
3. Implement the feature to make tests pass
4. Refactor while keeping tests green

The test instructions include:
- Specific UI elements, button labels, and interactions to verify
- Expected success and failure behaviors
- Empty state handling (when no records exist yet)
- Data assertions and state validations

---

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

---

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

---

- View pipeline value and weighted forecast at a glance
- See top priority tasks and overdue items
- Monitor recent activity feed across all entities
- Track at-risk clients with health scores
- Access quick actions for common tasks
- Filter view by time period (today, week, month)

## Recommended Approach: Test-Driven Development

See `product-plan/sections/dashboard/tests.md` for detailed test-writing instructions.

## What to Implement

### Components

Copy the Dashboard components from `product-plan/sections/dashboard/components/`:
- `Dashboard.tsx` — Main dashboard component

### Data Layer

The Dashboard component expects role-scoped data aggregated across all entities.

See `product-plan/sections/dashboard/types.ts` for complete type definitions.

### Callbacks

Wire up these user actions:
- `onViewTask(id)` — Navigate to task detail or open task modal
- `onCompleteTask(id)` — Mark task as completed
- `onViewActivity(id)` — Navigate to activity detail
- `onViewClient(id)` — Navigate to client/account detail
- `onCreateTask()` — Open create task modal/form
- `onCreateDeal()` — Open create deal modal/form
- `onViewAllTasks()` — Navigate to full tasks list
- `onViewAllActivities()` — Navigate to full activities list

### Empty States

- **No tasks:** Show "No tasks yet" with "Create Task" CTA
- **No activities:** Show "No recent activity" message
- **No at-risk clients:** Show "All clients healthy" message
- **First-time user:** Guide user to create first deal or contact

## Files to Reference

- `product-plan/sections/dashboard/README.md` — Feature overview
- `product-plan/sections/dashboard/tests.md` — Test-writing instructions
- `product-plan/sections/dashboard/components/` — React components
- `product-plan/sections/dashboard/types.ts` — TypeScript interfaces
- `product-plan/sections/dashboard/sample-data.json` — Test data
- `product-plan/sections/dashboard/screenshot.png` — Visual reference

## Done When

- [ ] Tests written for key user flows
- [ ] All tests pass
- [ ] Dashboard renders with real role-scoped data
- [ ] Empty states display properly
- [ ] All user actions work
- [ ] Time period filter updates data correctly
- [ ] Matches the visual design
- [ ] Responsive on mobile

---

- View list of all contacts and accounts with search/filter
- Switch between contacts and accounts tabs
- Create new contacts and accounts
- Edit contact/account details in side drawer
- View activity timeline for each contact/account
- Delete contacts/accounts with confirmation
- Toggle between table and grid views
- Bulk select and perform actions

## Recommended Approach: Test-Driven Development

See `product-plan/sections/contacts-accounts/tests.md` for detailed test-writing instructions.

## What to Implement

### Components

Copy components from `product-plan/sections/contacts-accounts/components/`:
- `ContactsAccounts.tsx` — Main component with tabs and views

### Data Layer

See `product-plan/sections/contacts-accounts/types.ts` for type definitions.

### Callbacks

Wire up these user actions:
- `onCreateContact()`, `onCreateAccount()` — Open create modals
- `onViewContact(id)`, `onViewAccount(id)` — Open side drawer with details
- `onEditContact(id, updates)`, `onEditAccount(id, updates)` — Save changes
- `onDeleteContact(id)`, `onDeleteAccount(id)` — Confirm and delete
- `onViewActivity(id)` — Navigate to activity detail
- `onViewDeal(id)` — Navigate to deal detail

### Empty States

- **No contacts yet:** Show "No contacts" with "Add Contact" CTA
- **No accounts yet:** Show "No accounts" with "Add Account" CTA
- **Search/filter returns nothing:** Show "No results found" with "Clear filters"
- **Contact with no activities:** Show "No activities yet" in timeline tab

## Files to Reference

- `product-plan/sections/contacts-accounts/README.md`
- `product-plan/sections/contacts-accounts/tests.md`
- `product-plan/sections/contacts-accounts/components/`
- `product-plan/sections/contacts-accounts/types.ts`
- `product-plan/sections/contacts-accounts/sample-data.json`
- `product-plan/sections/contacts-accounts/screenshot.png`

## Done When

- [ ] Tests written for key user flows
- [ ] All tests pass
- [ ] Can create, view, edit, and delete contacts and accounts
- [ ] Side drawer shows all tabs (overview, activity, edit)
- [ ] Table and grid views both work
- [ ] Search and filter work correctly
- [ ] Empty states display properly
- [ ] Matches visual design
- [ ] Responsive on mobile

---

- View deals organized by pipeline stage in kanban layout
- Drag and drop deals between stages
- See stage metrics (count, total value, weighted value)
- Create new deals with contact and account assignment
- View deal details in side drawer
- Edit deal properties inline
- Delete deals with confirmation
- Filter deals by owner, stage, or search query

## Recommended Approach: Test-Driven Development

See `product-plan/sections/pipeline-deals/tests.md` for detailed test-writing instructions.

## What to Implement

### Components

Copy components from `product-plan/sections/pipeline-deals/components/`:
- `PipelineDeals.tsx` — Kanban board component

### Data Layer

See `product-plan/sections/pipeline-deals/types.ts` for type definitions.

Weighted value calculation: `dealValue × stageProbability`

### Callbacks

Wire up these user actions:
- `onCreateDeal()` — Open create deal modal
- `onViewDeal(id)` — Open side drawer with deal details
- `onEditDeal(id, updates)` — Save deal changes
- `onDeleteDeal(id)` — Confirm and delete deal
- `onMoveDeal(id, newStageId)` — Move deal to different stage
- `onFilterByOwner(ownerId)`, `onFilterByStage(stageId)` — Filter deals

### Empty States

- **No deals yet:** Show "No deals in pipeline" with "Create Deal" CTA
- **Stage has no deals:** Show "No deals in this stage" in empty column
- **Filter returns no results:** Show "No matching deals" with "Clear filters"

## Files to Reference

- `product-plan/sections/pipeline-deals/README.md`
- `product-plan/sections/pipeline-deals/tests.md`
- `product-plan/sections/pipeline-deals/components/`
- `product-plan/sections/pipeline-deals/types.ts`
- `product-plan/sections/pipeline-deals/sample-data.json`
- `product-plan/sections/pipeline-deals/screenshot.png`

## Done When

- [ ] Tests written for key user flows
- [ ] All tests pass
- [ ] Kanban board renders with all stages
- [ ] Drag and drop works between stages
- [ ] Stage metrics calculate correctly (weighted values)
- [ ] Can create, view, edit, and delete deals
- [ ] Side drawer shows deal details with context
- [ ] Filters work correctly
- [ ] Empty states display properly
- [ ] Matches visual design
- [ ] Responsive (stacks columns on mobile)

---

- View chronological activity feed with type indicators
- Switch between activities and tasks tabs
- Log new activities (calls, meetings, emails, notes)
- Create tasks with due dates and priorities
- Mark tasks as complete inline
- Edit and delete activities/tasks
- Filter by entity (contact, account, deal)
- View related entity details for each activity/task

## Recommended Approach: Test-Driven Development

See `product-plan/sections/activities-tasks/tests.md` for detailed test-writing instructions.

## What to Implement

### Components

Copy components from `product-plan/sections/activities-tasks/components/`:
- `ActivitiesTasks.tsx` — Tabbed interface with activity feed and task list

### Data Layer

See `product-plan/sections/activities-tasks/types.ts` for type definitions.

### Callbacks

Wire up these user actions:
- `onLogActivity()` — Open log activity modal
- `onViewActivity(id)` — View activity detail
- `onDeleteActivity(id)` — Confirm and delete activity
- `onCreateTask()` — Open create task modal
- `onViewTask(id)` — View task detail
- `onEditTask(id, updates)` — Save task changes
- `onDeleteTask(id)` — Confirm and delete task
- `onCompleteTask(id)` — Mark task as complete
- `onViewContact(id)`, `onViewAccount(id)`, `onViewDeal(id)` — Navigate to related entities

### Empty States

- **No activities yet:** Show "No activities logged" with "Log Activity" CTA
- **No tasks yet:** Show "No tasks" with "Create Task" CTA
- **Filtered view empty:** Show "No matching items" with "Clear filters"

## Files to Reference

- `product-plan/sections/activities-tasks/README.md`
- `product-plan/sections/activities-tasks/tests.md`
- `product-plan/sections/activities-tasks/components/`
- `product-plan/sections/activities-tasks/types.ts`
- `product-plan/sections/activities-tasks/sample-data.json`
- `product-plan/sections/activities-tasks/screenshot.png`

## Done When

- [ ] Tests written for key user flows
- [ ] All tests pass
- [ ] Activity feed displays chronologically
- [ ] Can log new activities of all types
- [ ] Can create, complete, edit, and delete tasks
- [ ] Task completion toggles inline
- [ ] Related entities link correctly
- [ ] Filters work correctly
- [ ] Empty states display properly
- [ ] Matches visual design
- [ ] Responsive on mobile

---

- View key pipeline metrics (total value, weighted forecast, win rate, avg deal size)
- Analyze pipeline funnel with weighted values by stage
- Compare projected vs actual revenue over time
- Track performance metrics (sales cycle, conversion rate, velocity, quota attainment)
- View team performance leaderboard with rankings
- Filter analytics by time period (week, month, quarter, year, custom)
- Export reports to CSV or PDF
- Drill down into chart elements for details

## Recommended Approach: Test-Driven Development

See `product-plan/sections/analytics-reporting/tests.md` for detailed test-writing instructions.

## What to Implement

### Components

Copy components from `product-plan/sections/analytics-reporting/components/`:
- `AnalyticsReporting.tsx` — Analytics dashboard with charts and metrics

### Data Layer

See `product-plan/sections/analytics-reporting/types.ts` for type definitions.

**Calculations:**
- Weighted forecast: Sum of (dealValue × stageProbability) for all active deals
- Win rate: (wonDeals / (wonDeals + lostDeals)) × 100
- Conversion rate: Deals won / total deals created
- Pipeline velocity: Average deal value per day

### Callbacks

Wire up these user actions:
- `onTimePeriodChange(period, range)` — Update analytics for selected time period
- `onExport(format)` — Export report as CSV or PDF
- `onDrillDown(type, data)` — Navigate to detailed view
- `onViewTeamMember(id)` — View individual rep's performance
- `onFilterByOwner(ownerId)`, `onFilterByStage(stageId)` — Filter analytics

### Empty States

- **No data for period:** Show "No data available for this period"
- **No team members:** Show "Add team members to see performance"
- **Filtered view empty:** Show "No data matches filters" with "Clear filters"

## Files to Reference

- `product-plan/sections/analytics-reporting/README.md`
- `product-plan/sections/analytics-reporting/tests.md`
- `product-plan/sections/analytics-reporting/components/`
- `product-plan/sections/analytics-reporting/types.ts`
- `product-plan/sections/analytics-reporting/sample-data.json`
- `product-plan/sections/analytics-reporting/screenshot.png`

## Done When

- [ ] Tests written for key user flows
- [ ] All tests pass
- [ ] All charts render with correct data
- [ ] Metrics calculate correctly (weighted values, win rate, etc.)
- [ ] Time period filter updates all analytics
- [ ] Team leaderboard ranks correctly
- [ ] Export functionality works (CSV/PDF)
- [ ] Empty states display properly
- [ ] Matches visual design
- [ ] Responsive on mobile (charts stack/adapt)

---

