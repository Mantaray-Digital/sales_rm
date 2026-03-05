# HOOKS & DATA LAYER KNOWLEDGE BASE

## OVERVIEW

Bridge between Convex backend and UI components. One hook per feature domain. Two layers: Convex hooks (raw) and page hooks (composed).

## STRUCTURE

```
hooks/
├── convex/                  # Raw Convex data hooks (19 files)
│   ├── index.ts             # Re-exports all Convex hooks
│   ├── useContacts.ts       # Contact queries + mutations
│   ├── useAccounts.ts       # Account queries + mutations
│   ├── useDeals.ts          # Deal queries + mutations
│   ├── useLeads.ts          # Lead queries + mutations (618 lines — largest)
│   ├── useTasks.ts          # Task queries + mutations
│   ├── useActivities.ts     # Activity queries + mutations
│   ├── useForms.ts          # Form queries + mutations
│   ├── useTeams.ts          # Team + member management
│   ├── useAuth.ts           # Current user, login, logout
│   ├── usePermissions.ts    # RBAC permission checks
│   ├── useBilling.ts        # Subscription, plan limits
│   ├── useDashboard.ts      # Dashboard metrics
│   ├── useAnalytics.ts      # Analytics queries
│   ├── useNotifications.ts  # Notification queries + mutations
│   ├── useOrganization.ts   # Org settings
│   ├── useTags.ts           # Tag management
│   ├── useUsers.ts          # User list, invite
│   └── useLeadLists.ts      # Lead list management
│
├── useContactsPage.ts       # Composed: contacts + accounts + tags for ContactsPage
├── useActivitiesPage.ts     # Composed: activities + contacts + deals for ActivitiesPage
├── usePipelinePage.ts       # Composed: deals + stages + permissions for PipelinePage
├── useDashboard.ts          # Composed: dashboard metrics + recent items
├── usePipeline.ts           # Composed: pipeline data + deal operations
├── useLeadData.ts           # Composed: leads + stages + lists + tags (6 `as any`)
├── useContacts.ts           # Composed: contacts + search + filters
├── useActivities.ts         # Composed: activities + filtering
├── useNotifications.ts      # Composed: notification polling
├── useFormBuilderData.ts    # Composed: form + fields + submissions
└── useScrollAnimation.ts    # UI utility: intersection observer
```

## CONVENTIONS

- **`convex/` hooks**: Thin wrappers around Convex `useQuery`/`useMutation` — one per backend module
- **Root hooks** (`use*Page.ts`): Compose multiple Convex hooks for page-level data needs
- **Naming**: `convex/use[Feature].ts` for raw, `use[Feature]Page.ts` for composed
- **Return pattern**: `{ data, isLoading, error, mutate* }` — consistent across all hooks
- **Import path**: Page components import from `@/hooks/convex` or `@/hooks/use*Page`

## ANTI-PATTERNS

- **DO NOT** call Convex queries directly in components — always go through hooks
- **DO NOT** duplicate query logic — if a Convex hook exists, use it
- `useLeadData.ts` has 6 `as any` — fix these, don't add more
- `useContactsPage.ts` has 2 `as any` — same

## NOTES

- `convex/index.ts` re-exports everything — use for barrel imports
- Largest hook: `convex/useLeads.ts` (618 lines) — covers list, get, create, update, delete, move, score, convert
- Page hooks handle loading/error orchestration across multiple data sources
