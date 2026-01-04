# Contacts & Accounts Specification

## Overview
A comprehensive contact and account management system with separate tabs for contacts and companies. Users can browse, search, filter, and manage their customer database with flexible views (table or card grid), bulk actions, and detailed side drawer modals for editing and viewing activity history.

## User Flows
- User switches between Contacts and Accounts tabs to view different entity types
- User searches and filters lists by owner, tags, source, status, or industry
- User toggles between table view and card grid view based on preference
- User clicks a contact/account to open a side drawer modal with full details, activity history, and editing capabilities
- User selects multiple items and performs bulk actions (delete, tag, assign owner)
- User clicks quick add button to create new contact or account
- User uploads CSV to import contacts with field mapping and duplicate detection
- User links contacts to accounts and marks primary contact
- User views all contacts and deals associated with an account from the account detail drawer

## UI Requirements
- Tabbed interface with "Contacts" and "Accounts" tabs
- Search bar for quick filtering across names, emails, companies
- Filter dropdowns for owner, tags, source, status (contacts), industry (accounts)
- View toggle button to switch between table and card grid layouts
- Table view with columns: avatar/photo, name, email, company/industry, owner, tags, status
- Card grid view with avatar, name, key info arranged in responsive grid
- Quick add button prominently placed for creating new contact/account
- Bulk selection checkboxes with action bar (delete, assign owner, add tags)
- Side drawer modal (slides in from right) for contact/account details with tabs: Overview, Activity History, Edit
- Contact detail drawer shows: full profile, linked account, deals, tags, source, owner, activity timeline
- Account detail drawer shows: company info, linked contacts (with primary contact indicator), deals, tags, owner
- CSV import modal with field mapping interface and duplicate detection feedback
- Upload profile photo functionality for contacts
- Inline editing capabilities within the detail drawer
- Responsive design - drawer becomes full screen on mobile

## Configuration
- shell: true
