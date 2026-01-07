# Sales Task Framework Design

A comprehensive task automation system for closing more deals through intelligent task creation, playbooks, and escalation.

## Goals

- **Deal velocity** - Prompt next best actions to reduce time-to-close
- **Deal rescue** - Prevent deals from going cold with proactive alerts
- **Rep productivity** - Automate task scheduling so reps focus on selling
- **Pipeline hygiene** - Ensure no deal falls through the cracks

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    TRIGGER ENGINE                           │
│  Watches events, time conditions, and content patterns      │
└─────────────────────┬───────────────────────────────────────┘
                      │ fires
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   PLAYBOOK ENGINE                           │
│  Determines WHAT task to create based on rules & playbooks  │
└─────────────────────┬───────────────────────────────────────┘
                      │ creates
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                  TASK LIFECYCLE                             │
│  Manages reminders, escalation, and notifications           │
└─────────────────────────────────────────────────────────────┘
```

---

## 1. Trigger Engine

### Time-Based Triggers
| Trigger | Condition | Example Action |
|---------|-----------|----------------|
| `DEAL_STALE` | No activity for X days | "Re-engage" task |
| `STAGE_STUCK` | Same stage for X days | "Push for decision" task |
| `TASK_OVERDUE` | Task past due date | Escalation kicks in |
| `APPROACHING_CLOSE` | Close date within X days | "Confirm timeline" task |

### Event-Based Triggers
| Trigger | Fires When | Example Action |
|---------|------------|----------------|
| `STAGE_CHANGED` | Deal moves stages | Next playbook step |
| `ACTIVITY_LOGGED` | Activity created | Follow-up task |
| `DEAL_VALUE_CHANGED` | Value changes | "Update stakeholder map" |
| `OUTCOME_NEGATIVE` | Activity outcome = NEGATIVE | Escalation task |

### Keyword Triggers
Scans activity notes/descriptions for patterns:
- "send proposal" → Create "Send proposal" task
- "waiting for" → Create follow-up task
- "competitor mentioned" → Create "Competitive response" task
- "budget concern" → Create "ROI discussion" task

---

## 2. Playbook Engine (Fully Configurable)

Playbooks are organization-specific and tied to custom deal stages.

### Structure
```
Organization
  └── Playbook (e.g., "Enterprise Sales Process")
        └── PlaybookStageConfig (links to org's DealStage)
              └── PlaybookStep (task template + timing)
```

### How It Works
1. Deal enters a stage → First playbook step auto-creates as task
2. Rep completes task → Next step auto-creates
3. Deal moves to next stage → New stage playbook activates
4. Rules can inject tasks at any point (stale deal, negative outcome)

### Management Capabilities
| Action | Who Can Do It |
|--------|---------------|
| Create playbook | Admin |
| Add/edit/reorder steps | Admin, Manager |
| Link to deal stages | Admin, Manager |
| Set timing (due dates) | Admin, Manager |
| Clone playbook | Admin, Manager |
| Activate/deactivate | Admin |

---

## 3. Trigger Rules (Configurable)

Rules handle edge cases beyond playbooks.

### Rule Structure
```
TriggerRule
  ├── Trigger Type: TIME_BASED | EVENT_BASED | KEYWORD
  ├── Conditions: [field, operator, value]
  ├── Action: Create task from TaskTemplate
  ├── Priority Override: HIGH | MEDIUM | LOW
  ├── Due Date: +X days relative
  └── Enabled: true/false
```

### Example Rules
- **Stale Deal**: `lastActivityAt > 7 days` → "Re-engage Contact" (HIGH)
- **Negative Call**: `activity.outcome = NEGATIVE` → "Recovery Strategy" + notify manager
- **Proposal Keyword**: `description contains "send proposal"` → "Draft Proposal" (+2 days)

---

## 4. Task Lifecycle

### States
```
TODO → IN_PROGRESS → COMPLETED
  │         │
  │         └──→ OVERDUE (visual state based on dueDate)
  │
  └──→ SNOOZED (postponed with new date)
  └──→ SKIPPED (intentionally not doing, with reason)
```

### Assignment
- Default: Deal owner receives all tasks
- Manual override: Reassign to any team member
- Future: Role-based routing (Sales Ops, Sales Engineer)

---

## 5. Escalation Policy (Configurable)

Graduated response for overdue tasks:

| Timeline | Visual | Action |
|----------|--------|--------|
| Due today | Yellow indicator | - |
| Day 1 overdue | Red "OVERDUE" badge | In-app notification |
| Day 3 overdue | - | Auto-bump to HIGH priority |
| Day 5 overdue | - | Notify manager |
| Day 7+ overdue | - | Flag deal as "At Risk" |

Thresholds configurable per organization.

---

## 6. Notifications

### Types
| Type | Description |
|------|-------------|
| `TASK_CREATED` | New task assigned |
| `TASK_DUE_SOON` | Task due tomorrow |
| `TASK_OVERDUE` | Task past due date |
| `TASK_ESCALATED` | Priority bumped |
| `MANAGER_ALERT` | Team member overdue tasks |
| `DEAL_AT_RISK` | Deal flagged by escalation |

### Channels
- **Phase 1**: In-app only (notification bell, task list)
- **Future**: Email, Slack/Teams (architecture ready)

---

## 7. Dashboard Widgets

### Rep View
- My Tasks Today (sorted by priority)
- Overdue Tasks (with days count)
- Upcoming Tasks (next 7 days)
- Suggested Actions (playbook + rule-triggered)

### Manager View
- Team Overdue (roll-up by rep)
- Deals at Risk (flagged by escalation)
- Pipeline Health (% deals with recent activity)

---

## Data Models

### New Models

```prisma
model Playbook {
  id             String   @id @default(cuid())
  organizationId String
  name           String
  description    String?
  isActive       Boolean  @default(true)
  createdById    String
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  stageConfigs   PlaybookStageConfig[]
}

model PlaybookStageConfig {
  id          String   @id @default(cuid())
  playbookId  String
  dealStageId String
  order       Int

  playbook    Playbook @relation(...)
  dealStage   DealStage @relation(...)
  steps       PlaybookStep[]
}

model PlaybookStep {
  id              String   @id @default(cuid())
  stageConfigId   String
  taskTemplateId  String
  order           Int
  dueDaysOffset   Int      // days after stage entry or previous step
  relativeTo      String   // "STAGE_ENTRY" | "PREVIOUS_STEP"

  stageConfig     PlaybookStageConfig @relation(...)
  taskTemplate    TaskTemplate @relation(...)
}

model TaskTemplate {
  id              String   @id @default(cuid())
  organizationId  String
  title           String
  description     String?
  defaultPriority Priority @default(MEDIUM)
  defaultDuration Int?     // minutes
  createdById     String
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model TriggerRule {
  id              String      @id @default(cuid())
  organizationId  String
  name            String
  triggerType     TriggerType // TIME_BASED, EVENT_BASED, KEYWORD
  conditions      Json        // [{field, operator, value}]
  taskTemplateId  String
  priorityOverride Priority?
  dueDaysOffset   Int         @default(1)
  isEnabled       Boolean     @default(true)
  createdById     String
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt
}

model EscalationPolicy {
  id              String   @id @default(cuid())
  organizationId  String
  name            String
  thresholds      Json     // [{days, action, notifyManager}]
  isDefault       Boolean  @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

enum TriggerType {
  TIME_BASED
  EVENT_BASED
  KEYWORD
}
```

### Extend Existing Task Model

```prisma
model Task {
  // ... existing fields ...

  // New fields
  escalationLevel  Int       @default(0)
  lastEscalatedAt  DateTime?
  snoozedUntil     DateTime?
  skippedReason    String?
  sourceType       String?   // "PLAYBOOK" | "RULE" | "MANUAL"
  sourceId         String?   // playbookStepId or triggerRuleId
}
```

---

## Governance

| Role | Permissions |
|------|-------------|
| **Admin** | Full access: create playbooks, rules, templates, policies |
| **Manager** | Customize: edit playbooks/rules for their team, clone templates |
| **Rep** | Use: complete tasks, snooze, skip, view dashboard |

---

## Services to Implement

| Service | Responsibility |
|---------|----------------|
| `TriggerService` | Evaluates conditions, fires triggers |
| `PlaybookService` | Manages playbooks, advances steps |
| `RuleEngineService` | Evaluates and executes trigger rules |
| `TaskAutomationService` | Creates tasks from templates |
| `EscalationService` | Runs graduated escalation logic |
| `SchedulerService` | Cron jobs for time-based triggers |
| `NotificationService` | Dispatches notifications (extensible) |

---

## Key Files to Modify/Create

### API (apps/api/src/)
- `prisma/schema.prisma` - Add new models
- `playbooks/` - New module for playbook management
- `trigger-rules/` - New module for rule configuration
- `task-templates/` - New module for template management
- `automation/` - New module for trigger/escalation services
- `tasks/tasks.service.ts` - Extend for automation integration
- `notifications/notifications.service.ts` - Add delivery logic

### Web (apps/web/src/)
- `components/sections/playbooks/` - Playbook management UI
- `components/sections/trigger-rules/` - Rule builder UI
- `components/sections/task-templates/` - Template management
- `components/dashboard/` - New widgets for tasks/deals at risk
- `app/(app)/settings/automation/` - Settings pages for automation

---

## Implementation Phases (Suggested)

### Phase 1: Foundation
- Task templates model and CRUD
- Extend Task model with new fields
- Basic notification delivery (in-app)

### Phase 2: Trigger Engine
- Time-based trigger service (cron)
- Event-based triggers (hook into deals/activities)
- Scheduler service

### Phase 3: Playbooks
- Playbook data models
- Playbook management API
- Playbook execution engine
- Management UI

### Phase 4: Rules
- Trigger rule data models
- Rule builder API
- Keyword scanning service
- Rule builder UI

### Phase 5: Escalation & Dashboard
- Escalation policy configuration
- Escalation service (cron)
- Dashboard widgets
- Manager views
