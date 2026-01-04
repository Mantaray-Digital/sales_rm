# Activities & Tasks Specification

## Overview
A comprehensive activity logging and task management system with separate tabs for viewing activity history and managing tasks. Users can log interactions, create follow-up tasks, and track completion with advanced filtering and search capabilities.

## User Flows
- User switches between Activities and Tasks tabs to view different record types
- User clicks "Log Activity" to record a call, meeting, email, or note with linked contact/account/deal
- User clicks "Add Task" to create a new to-do with due date, priority, assignee, and linked records
- User filters activities by type, owner, contact, deal, or date range
- User filters tasks by status, priority, assignee, due date, or linked records
- User searches for specific activities or tasks across all records
- User clicks on an activity or task to view full details
- User checks off tasks to mark them complete
- User views overdue tasks with visual warnings

## UI Requirements
- Tabbed interface with "Activities" and "Tasks" tabs
- Quick action buttons prominently placed: "Log Activity" and "Add Task"
- Search bar and filter panel with options for: type, owner, contact, deal, date range, status, priority
- Activity feed showing: type icons, timestamps, linked contact/account/deal, outcome, duration, notes/description
- Activities displayed in reverse chronological order (newest first)
- Task list showing: due date with overdue warnings, priority badges, status, assignee, linked records, description, completion checkbox
- Tasks organized by status (overdue, due soon, upcoming) with visual priority indicators
- Inline task completion (click checkbox to mark done)
- Activity type icons (phone for calls, envelope for emails, calendar for meetings, note for notes)
- Outcome badges for activities (positive/neutral/negative)
- Responsive design - tabs stack on mobile, filters collapse

## Configuration
- shell: true
