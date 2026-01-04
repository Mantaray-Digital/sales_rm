# Pipeline & Deals Specification

## Overview
A visual pipeline management system with kanban board layout showing deals organized by stage. Users can drag deals between stages, view pipeline metrics, and manage opportunities through the sales process with comprehensive filtering and bulk actions.

## User Flows
- User views kanban board with deals organized by stage columns
- User drags and drops deals between stages to progress them through the pipeline
- User clicks on a deal card to open side drawer with full details, activity history, and editing capabilities
- User filters deals by owner, value range, contact/account, tags, or date range
- User searches for specific deals across all stages
- User selects multiple deals for bulk actions (delete, tag, assign owner)
- User clicks "Add Deal" button to create a new opportunity
- User views pipeline metrics (total value, weighted value, deal count, win rate) at the top of the board

## UI Requirements
- Kanban board layout with horizontal columns for each deal stage
- Deal cards displaying: deal value, contact/account name, owner, tags, probability percentage, weighted value, next activity or last contacted date
- Pipeline metrics header showing: total pipeline value, weighted value, deal count, win rate
- Search bar and filter panel with options for: owner, value range, contact/account, tags, date range
- Quick add button prominently placed for creating new deals
- Drag-and-drop functionality to move deals between stages
- Bulk selection checkboxes on deal cards with action bar (delete, assign owner, add tags)
- Side drawer modal (slides in from right) for deal details with tabs: Overview, Activity History, Edit
- Deal detail drawer shows: full deal information, linked contact/account, activity timeline, next steps, edit capabilities
- Stage columns show deal count and total value for that stage
- Responsive design - board scrolls horizontally on mobile, drawer becomes full screen on mobile

## Configuration
- shell: true
