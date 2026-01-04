# Test Instructions

These test-writing instructions are **framework-agnostic**. Adapt them to your testing setup (Jest, Vitest, Playwright, Cypress, React Testing Library, RSpec, Minitest, PHPUnit, etc.).

## Overview

Write comprehensive tests for all user flows, edge cases, and empty states. Follow test-driven development: write tests first, then implement to make them pass.

## User Flow Tests

### Primary Flows

Test the main user journeys through this section including:
- Creating new records
- Viewing record lists and details
- Editing existing records
- Deleting records with confirmation
- Filtering and searching
- Navigation and routing

For each flow, test both success and failure paths.

### Success Path Example

**Setup:**
- Valid test data from sample-data.json
- Mocked API responses for success

**Steps:**
1. User navigates to the section
2. User interacts with UI elements (buttons, forms, etc.)
3. User completes the action

**Expected Results:**
- UI updates correctly
- Data is saved/updated
- Success feedback shown to user
- Navigation occurs if expected

### Failure Path Example

**Setup:**
- Simulated error conditions (API errors, validation failures)

**Steps:**
1. User attempts the action with invalid data or during error condition

**Expected Results:**
- Error message displayed clearly
- UI remains in usable state
- Data is not corrupted
- User can retry or cancel

## Empty State Tests

Always test empty states thoroughly:

### Primary Empty State

**Scenario:** User has no records yet (first-time or all deleted)

**Expected Results:**
- Empty state message is visible and helpful
- Primary CTA is present and functional
- No blank screens or broken layouts

### Filtered Empty State

**Scenario:** Filter/search returns no results

**Expected Results:**
- "No results" message shown
- Option to clear filters
- Helpful guidance provided

## Component Interaction Tests

Test all interactive elements:
- Button clicks call correct callbacks
- Form inputs validate properly
- Modals/drawers open and close
- Keyboard navigation works
- Hover states appear

## Edge Cases

Test boundary conditions:
- Very long text values
- Large datasets (100+ items)
- Missing optional data
- Rapid user interactions
- Network delays

## Accessibility

- All interactive elements keyboard accessible
- Form fields have labels
- Error messages announced to screen readers
- Focus management after actions

## Sample Test Data

Use data from `sample-data.json` or create test variations with edge cases.

---

**Note:** Expand these instructions based on your specific section's user flows from the spec.md file.
