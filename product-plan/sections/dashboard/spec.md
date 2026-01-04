# Dashboard Specification

## Overview
A modern, role-based dashboard displaying key sales metrics, tasks, activities, and alerts in a visually striking bento-style card layout. Data is automatically scoped to the user's permission level—Reps see their own data, Managers see team aggregates, and Admins see organization-wide metrics.

## User Flows
- User lands on dashboard and sees metrics scoped to their role (Rep: own data, Manager: team data, Admin: org-wide)
- User filters dashboard by time period using presets (Today, This Week, This Month, This Quarter) or custom date range
- User clicks quick action buttons to add deals, contacts, tasks, or log activities
- User clicks on metrics or list items to navigate to detailed views
- User reviews at-risk alerts for stalled deals, at-risk clients, and overdue touchpoints

## UI Requirements
- Bento-style card layout with asymmetric grid (varying card sizes create visual interest)
- Metric cards displaying: pipeline value & deal counts, performance metrics (win rate, close rate, revenue targets)
- Task list card showing tasks due today and overdue items
- Activity feed card with recent interactions
- At-risk alerts section highlighting stalled deals, at-risk clients, overdue touchpoints
- Time period filter bar with preset buttons (Today, This Week, This Month, This Quarter) and custom date range picker
- Quick action floating buttons or header actions: Add Deal, Add Contact, Add Task, Log Activity
- All metrics and items clickable to navigate to full detail views
- Data automatically scoped by user role
- Mobile responsive—bento layout stacks gracefully on smaller screens

## Configuration
- shell: true
