# Milestone 4: Pipeline & Deals

> **Provide alongside:** `product-overview.md`
> **Prerequisites:** Milestone 1 (Foundation) complete

## Goal

Implement the Pipeline & Deals section — visual kanban board for tracking deals through stages with weighted forecasting.

## Overview

The pipeline view uses a kanban board layout where deals are organized by stage and can be dragged between columns. Each stage column shows metrics (count, total value, weighted value). The side drawer provides deal detail views with contact/account context.

**Key Functionality:**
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
