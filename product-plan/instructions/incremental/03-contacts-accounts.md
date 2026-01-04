# Milestone 3: Contacts & Accounts

> **Provide alongside:** `product-overview.md`
> **Prerequisites:** Milestone 1 (Foundation) complete

## Goal

Implement the Contacts & Accounts section — manage contacts, companies, and their relationships to build your customer database.

## Overview

This section provides a comprehensive view of contacts (individuals) and accounts (companies). Users can switch between tabs, toggle between table and grid views, search and filter, and manage relationships. The side drawer pattern allows for quick viewing and editing without leaving the main list view.

**Key Functionality:**
- View list of all contacts and accounts with search/filter
- Switch between contacts and accounts tabs
- Create new contacts and accounts
- Edit contact/account details in side drawer
- View activity timeline for each contact/account
- Delete contacts/accounts with confirmation
- Toggle between table and grid views
- Bulk select and perform actions

## Recommended Approach: Test-Driven Development

See `product-plan/sections/contacts-accounts/tests.md` for detailed test-writing instructions.

## What to Implement

### Components

Copy components from `product-plan/sections/contacts-accounts/components/`:
- `ContactsAccounts.tsx` — Main component with tabs and views

### Data Layer

See `product-plan/sections/contacts-accounts/types.ts` for type definitions.

### Callbacks

Wire up these user actions:
- `onCreateContact()`, `onCreateAccount()` — Open create modals
- `onViewContact(id)`, `onViewAccount(id)` — Open side drawer with details
- `onEditContact(id, updates)`, `onEditAccount(id, updates)` — Save changes
- `onDeleteContact(id)`, `onDeleteAccount(id)` — Confirm and delete
- `onViewActivity(id)` — Navigate to activity detail
- `onViewDeal(id)` — Navigate to deal detail

### Empty States

- **No contacts yet:** Show "No contacts" with "Add Contact" CTA
- **No accounts yet:** Show "No accounts" with "Add Account" CTA
- **Search/filter returns nothing:** Show "No results found" with "Clear filters"
- **Contact with no activities:** Show "No activities yet" in timeline tab

## Files to Reference

- `product-plan/sections/contacts-accounts/README.md`
- `product-plan/sections/contacts-accounts/tests.md`
- `product-plan/sections/contacts-accounts/components/`
- `product-plan/sections/contacts-accounts/types.ts`
- `product-plan/sections/contacts-accounts/sample-data.json`
- `product-plan/sections/contacts-accounts/screenshot.png`

## Done When

- [ ] Tests written for key user flows
- [ ] All tests pass
- [ ] Can create, view, edit, and delete contacts and accounts
- [ ] Side drawer shows all tabs (overview, activity, edit)
- [ ] Table and grid views both work
- [ ] Search and filter work correctly
- [ ] Empty states display properly
- [ ] Matches visual design
- [ ] Responsive on mobile
