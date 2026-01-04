# Milestone 6: Analytics & Reporting

> **Provide alongside:** `product-overview.md`
> **Prerequisites:** Milestone 1 (Foundation) complete

## Goal

Implement the Analytics & Reporting section — sales dashboards, performance metrics, and projections vs actuals analysis.

## Overview

This section provides comprehensive sales analytics including pipeline funnel visualization, revenue trends, performance metrics, and team leaderboards. Users can filter by time period and export reports. The analytics help track quota attainment, forecast accuracy, and identify performance trends.

**Key Functionality:**
- View key pipeline metrics (total value, weighted forecast, win rate, avg deal size)
- Analyze pipeline funnel with weighted values by stage
- Compare projected vs actual revenue over time
- Track performance metrics (sales cycle, conversion rate, velocity, quota attainment)
- View team performance leaderboard with rankings
- Filter analytics by time period (week, month, quarter, year, custom)
- Export reports to CSV or PDF
- Drill down into chart elements for details

## Recommended Approach: Test-Driven Development

See `product-plan/sections/analytics-reporting/tests.md` for detailed test-writing instructions.

## What to Implement

### Components

Copy components from `product-plan/sections/analytics-reporting/components/`:
- `AnalyticsReporting.tsx` — Analytics dashboard with charts and metrics

### Data Layer

See `product-plan/sections/analytics-reporting/types.ts` for type definitions.

**Calculations:**
- Weighted forecast: Sum of (dealValue × stageProbability) for all active deals
- Win rate: (wonDeals / (wonDeals + lostDeals)) × 100
- Conversion rate: Deals won / total deals created
- Pipeline velocity: Average deal value per day

### Callbacks

Wire up these user actions:
- `onTimePeriodChange(period, range)` — Update analytics for selected time period
- `onExport(format)` — Export report as CSV or PDF
- `onDrillDown(type, data)` — Navigate to detailed view
- `onViewTeamMember(id)` — View individual rep's performance
- `onFilterByOwner(ownerId)`, `onFilterByStage(stageId)` — Filter analytics

### Empty States

- **No data for period:** Show "No data available for this period"
- **No team members:** Show "Add team members to see performance"
- **Filtered view empty:** Show "No data matches filters" with "Clear filters"

## Files to Reference

- `product-plan/sections/analytics-reporting/README.md`
- `product-plan/sections/analytics-reporting/tests.md`
- `product-plan/sections/analytics-reporting/components/`
- `product-plan/sections/analytics-reporting/types.ts`
- `product-plan/sections/analytics-reporting/sample-data.json`
- `product-plan/sections/analytics-reporting/screenshot.png`

## Done When

- [ ] Tests written for key user flows
- [ ] All tests pass
- [ ] All charts render with correct data
- [ ] Metrics calculate correctly (weighted values, win rate, etc.)
- [ ] Time period filter updates all analytics
- [ ] Team leaderboard ranks correctly
- [ ] Export functionality works (CSV/PDF)
- [ ] Empty states display properly
- [ ] Matches visual design
- [ ] Responsive on mobile (charts stack/adapt)
