# Milestone 5: Activities & Tasks

> **Provide alongside:** `product-overview.md`
> **Prerequisites:** Milestone 1 (Foundation) complete

## Goal

Implement the Activities & Tasks section — log interactions, schedule follow-ups, and never miss a touchpoint with automated reminders.

## Overview

This section provides a chronological activity feed and task management interface. Users can switch between tabs to view logged interactions (calls, meetings, emails, notes) and upcoming/overdue tasks. Each item links to related contacts, accounts, or deals for context.

**Key Functionality:**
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
