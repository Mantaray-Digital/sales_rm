# Activities Design - Milestone 5

## Overview

User-initiated activity logging (calls, emails, meetings, notes) that integrates with the deal audit trail. Activities can be logged from the Activities page or directly from a Deal drawer.

## Decisions

- **Activity types:** Call, Email, Meeting, Note (all 4)
- **Optional fields:** Duration (minutes), Occurred at (datetime)
- **Log from:** Activities page + Deal drawer (modal form)
- **Activities page filter:** Toggle between "All" and "User Activities"
- **Deal drawer:** Shows full audit trail (system + user activities)

## Data Model

Uses existing `Activity` Prisma model. Activity types to support:

**User-logged types:**
- `CALL` - Phone call
- `EMAIL` - Email correspondence
- `MEETING` - Scheduled meeting
- `NOTE` - General note

**System types (already exist):**
- `DEAL_CREATED`, `STAGE_CHANGE`, `VALUE_CHANGE`
- `DEAL_WON`, `DEAL_LOST`, `DEAL_REOPENED`

**Fields:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| type | enum | Yes | Activity type |
| subject | string | Yes | Short title |
| description | string | No | Full details |
| outcome | enum | No | POSITIVE/NEUTRAL/NEGATIVE |
| duration | int | No | Minutes (for Call/Meeting) |
| occurredAt | datetime | No | Defaults to now |
| dealId | string | No | Linked deal |
| contactId | string | No | Linked contact |
| accountId | string | No | Linked account |
| userId | string | Yes | Who logged it |

## Backend API

### Endpoints

```
POST   /activities           - Log new activity
GET    /activities           - List activities (paginated, filtered)
GET    /activities/:id       - Get single activity
PATCH  /activities/:id       - Update activity
DELETE /activities/:id       - Soft delete activity
```

### GET /activities Query Params

| Param | Type | Description |
|-------|------|-------------|
| type | string | Filter by type(s), comma-separated |
| dealId | string | Filter by linked deal |
| contactId | string | Filter by linked contact |
| accountId | string | Filter by linked account |
| userId | string | Filter by who logged it |
| from | date | Start of date range |
| to | date | End of date range |
| includeSystem | boolean | Include system events (default: true) |
| limit | number | Page size (default: 20) |
| offset | number | Pagination offset |

## Frontend Components

### Activities Page (`/activities`)

**Layout:**
- Header: "Activities" title + "Log Activity" button
- Toggle: "All" | "User Activities"
- Optional filter bar: type dropdown, date range, entity search
- Activity feed: chronological, newest first

**Activity Card:**
- Type icon (Phone, Mail, Calendar, StickyNote, or system icon)
- Subject as title
- Description (truncated, expandable on click)
- Relative timestamp ("2 hours ago")
- User avatar + name
- Linked entities as clickable chips
- Outcome badge (green/gray/red)
- Edit/Delete on hover (user activities only)

**Empty State:**
"No activities yet" with "Log Activity" CTA

### Log Activity Modal

**Trigger:** "Log Activity" button (Activities page or Deal drawer)

**Form Fields:**
1. Type (required) - 4 icon buttons
2. Subject (required) - Text input
3. Description (optional) - Textarea
4. Outcome (optional) - 3 icon buttons (positive/neutral/negative)
5. Duration (optional) - Number input, shown for Call/Meeting only
6. Occurred at (optional) - Datetime picker, defaults to now
7. Link to (optional) - Entity search (Deal/Contact/Account)

**When opened from Deal drawer:**
- Deal pre-selected (read-only)
- Contact/Account auto-populated from deal

### Deal Drawer Integration

**Activity Tab:**
- "Log Activity" button at top
- Same activity feed display
- Shows ALL activities (system + user) for full audit trail
- Compact card variant for drawer context
- Edit/Delete for user activities only

## Implementation Order

1. Backend: Add CRUD endpoints for activities
2. Backend: Add user activity types to enum if needed
3. Frontend: Create ActivityCard component
4. Frontend: Create LogActivityModal component
5. Frontend: Build Activities page with feed and filters
6. Frontend: Integrate Log Activity into Deal drawer
7. Frontend: Add edit/delete functionality

## Success Criteria

- [ ] Can log all 4 activity types with optional duration/datetime
- [ ] Activities page shows chronological feed
- [ ] Toggle filters between all vs user activities
- [ ] Can log activity from Deal drawer (deal pre-linked)
- [ ] Activities appear in Deal audit trail
- [ ] Can edit/delete user-logged activities
- [ ] System events remain read-only
