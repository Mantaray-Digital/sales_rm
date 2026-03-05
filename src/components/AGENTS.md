# UI COMPONENTS KNOWLEDGE BASE

## OVERVIEW

All UI components. Organized by domain (sections), app chrome (shell), and primitives (ui).

## STRUCTURE

```
components/
├── sections/                    # Feature-specific UI (THE main components)
│   ├── contacts-accounts/       # ContactsAccounts, ContactDetailsDrawer, AccountDetailsDrawer, EditAccountModal
│   ├── pipeline-deals/          # PipelineDeals (kanban), DealModal, CloseDealModal, StageManagement
│   ├── leads/                   # Pipeline-leads (kanban), LeadDetailDrawer
│   ├── activities-tasks/        # ActivitiesTasks combined view
│   ├── dashboard/               # Dashboard metrics and widgets
│   ├── forms/                   # FormBuilder, FormFieldEditor, FormPreview
│   └── analytics-reporting/     # Analytics charts and reports
├── shell/                       # App chrome — AppShell, MainNav, UserMenu, Sidebar, SearchDialog
├── ui/                          # Primitives — Button, Dialog, Input, Select, Badge, Card, etc.
├── auth/                        # SignInForm, SignUpForm, ForgotPassword, ResetPassword, AuthGuard
├── billing/                     # PricingCards, BillingPortal, PlanComparison, UsageMetrics
├── marketing/                   # LandingHero, Features, Testimonials, Pricing, FAQ, Footer
└── providers/                   # ConvexClientProvider, SWRProvider, PostHogProvider
```

## WHERE TO LOOK

| Task | Location |
|------|----------|
| Edit deal pipeline UI | `sections/pipeline-deals/PipelineDeals.tsx` (1229 lines) |
| Edit contacts/accounts | `sections/contacts-accounts/ContactsAccounts.tsx` (1072 lines) |
| Edit leads pipeline | `sections/leads/Pipeline-leads.tsx` (1065 lines) |
| Edit lead detail panel | `sections/leads/LeadDetailDrawer.tsx` (1055 lines) |
| Edit app navigation | `shell/` — AppShell, MainNav, Sidebar |
| Add UI primitive | `ui/` — follows shadcn/ui pattern |
| Edit auth forms | `auth/` — sign in/up forms |
| Edit billing UI | `billing/` — pricing, portal |
| Edit landing page | `marketing/` — hero, features, etc. |

## CONVENTIONS

- **sections/** components receive data via props from parent `*Client.tsx` pages
- **No direct data fetching** in section components — hooks live in `src/hooks/`
- **Shell** components access user/org data through Convex hooks
- **ui/** follows shadcn/ui pattern — composable, Tailwind-styled primitives
- **Icons**: lucide-react exclusively
- **Styling**: Tailwind v4, `clsx` + `tailwind-merge` for conditional classes

## ANTI-PATTERNS

- **DO NOT** redesign or restyle `product-plan/` reference components
- **DO NOT** fetch data directly in section components — pass via props
- **DO NOT** add new `as any` — ContactsAccounts.tsx already has 11 instances (worst offender)

## COMPLEXITY HOTSPOTS

Files >1000 lines require extra care — state management, drag-drop, multi-entity interactions:
- `pipeline-deals/PipelineDeals.tsx` (1229) — Kanban drag-drop, filtering, deal CRUD
- `contacts-accounts/ContactsAccounts.tsx` (1072) — Dual tab, grid/table views, bulk ops, CSV import
- `leads/Pipeline-leads.tsx` (1065) — Lead kanban, scoring, temperature tracking
- `leads/LeadDetailDrawer.tsx` (1055) — Full lead panel, activities, conversion
