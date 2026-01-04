# Milestone 2: Dashboard

> **Provide alongside:** `product-overview.md`
> **Prerequisites:** Milestone 1 (Foundation) complete

## Goal

Implement the Dashboard section — central hub showing tasks, pipeline metrics, recent activities, and at-risk clients at a glance.

## Overview

The Dashboard provides sales reps, managers, and admins with a personalized command center. It displays role-scoped data including pipeline value, top tasks, recent activity feed, and client health alerts. The bento-style layout adapts to different screen sizes while maintaining visual hierarchy and quick access to key actions.

**Key Functionality:**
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
