# SalesRM CRM - End-to-End Testing Document

## Table of Contents
1. [Overview](#overview)
2. [Test Environment Setup](#test-environment-setup)
3. [User Roles & Permissions](#user-roles--permissions)
4. [Authentication Tests](#1-authentication-tests)
5. [Dashboard Tests](#2-dashboard-tests)
6. [Contacts Tests](#3-contacts-tests)
7. [Accounts Tests](#4-accounts-tests)
8. [Pipeline Tests](#5-pipeline-tests)
9. [Activities Tests](#6-activities-tests)
10. [Tasks Tests](#7-tasks-tests)
11. [Team Activity Tests](#8-team-activity-tests)
12. [Pending Approvals Tests](#9-pending-approvals-tests)
13. [Settings Tests](#10-settings-tests)
14. [Cross-Feature Tests](#11-cross-feature-tests)
15. [Performance Tests](#12-performance-tests)
16. [Security Tests](#13-security-tests)

---

## Overview

**Application:** SalesRM CRM
**Frontend URL:** https://web-mu-kohl-54.vercel.app
**API URL:** https://api-elysia-black.vercel.app/api/v1
**Tech Stack:** Next.js 16, Elysia.js, Prisma, PostgreSQL

---

## Test Environment Setup

### Prerequisites
- Test accounts for each role (ADMIN, MANAGER, REP)
- Clean test organization or ability to reset data
- Browser with DevTools access

### Test Accounts Template
| Role | Email | Password | Organization |
|------|-------|----------|--------------|
| ADMIN | admin@test.com | Test123! | Test Org |
| MANAGER | manager@test.com | Test123! | Test Org |
| REP | rep@test.com | Test123! | Test Org |

---

## User Roles & Permissions

| Feature | ADMIN | MANAGER | REP |
|---------|-------|---------|-----|
| Dashboard | ✅ | ✅ | ✅ |
| Contacts/Accounts | ✅ Full | ✅ Team | ✅ Own |
| Pipeline | ✅ Full | ✅ Team | ✅ Own |
| Activities | ✅ Full | ✅ Team | ✅ Own |
| Tasks | ✅ Full | ✅ Team | ✅ Own |
| Team Activity | ✅ | ✅ | ❌ |
| Pending Approvals | ✅ Approve | ✅ Approve | View Only |
| Settings - Organization | ✅ | ❌ | ❌ |
| Settings - Teams | ✅ | ✅ | ❌ |
| Settings - Roles | ✅ | ❌ | ❌ |
| Settings - Approval Rules | ✅ | ❌ | ❌ |
| Settings - Playbooks | ✅ | ❌ | ❌ |
| Settings - Task Templates | ✅ | ❌ | ❌ |

---

## 1. Authentication Tests

### 1.1 Sign Up (New Organization)

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| AUTH-001 | Valid registration | 1. Go to /signup<br>2. Enter name, email, password, org name<br>3. Click Sign Up | User created, redirected to dashboard, default deal stages created |
| AUTH-002 | Duplicate email | 1. Go to /signup<br>2. Enter existing email<br>3. Submit | Error: "User with this email already exists" |
| AUTH-003 | Invalid email format | 1. Go to /signup<br>2. Enter invalid email (no @)<br>3. Submit | Validation error on email field |
| AUTH-004 | Weak password | 1. Go to /signup<br>2. Enter password < 6 chars<br>3. Submit | Validation error on password field |
| AUTH-005 | Empty required fields | 1. Go to /signup<br>2. Leave fields empty<br>3. Submit | Validation errors on required fields |

### 1.2 Sign In

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| AUTH-010 | Valid login | 1. Go to /signin<br>2. Enter valid credentials<br>3. Click Sign In | Redirected to dashboard |
| AUTH-011 | Invalid password | 1. Go to /signin<br>2. Enter wrong password<br>3. Submit | Error: "Invalid credentials" |
| AUTH-012 | Non-existent user | 1. Go to /signin<br>2. Enter non-registered email<br>3. Submit | Error: "Invalid credentials" |
| AUTH-013 | Session persistence | 1. Sign in<br>2. Close browser<br>3. Reopen and navigate to app | User still authenticated |
| AUTH-014 | Sign out | 1. Sign in<br>2. Click sign out<br>3. Try to access /dashboard | Redirected to /signin |

### 1.3 Team Invitation

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| AUTH-020 | Valid invitation token | 1. Go to /invite/[valid-token]<br>2. Enter password<br>3. Submit | Account created, joined organization |
| AUTH-021 | Invalid/expired token | 1. Go to /invite/invalid-token | Error message, cannot proceed |
| AUTH-022 | Already used token | 1. Accept invitation<br>2. Try same token again | Error: Token already used |

### 1.4 Session & Cache Management

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| AUTH-030 | Cache cleared on logout | 1. Sign in as User A<br>2. Load contacts<br>3. Sign out<br>4. Sign in as User B | User B sees only their data, no User A cache |
| AUTH-031 | Cache cleared on user switch | 1. Sign in as User A<br>2. Navigate to pipeline<br>3. Sign out<br>4. Sign in as User B (different org) | No data leakage between organizations |

---

## 2. Dashboard Tests

### 2.1 Dashboard Loading

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| DASH-001 | Dashboard loads | 1. Sign in<br>2. Navigate to /dashboard | All widgets load without errors |
| DASH-002 | Empty state | 1. Sign in to new org with no data | Appropriate empty states shown |
| DASH-003 | Metrics accuracy | 1. Create 3 deals with known values<br>2. View dashboard | Pipeline value matches sum of deals |

### 2.2 Dashboard Widgets

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| DASH-010 | Pipeline value card | 1. View dashboard<br>2. Click pipeline card | Navigates to /pipeline |
| DASH-011 | Win rate card | 1. Close 2 deals (1 won, 1 lost)<br>2. View dashboard | Win rate shows 50% |
| DASH-012 | Tasks widget | 1. Create overdue task<br>2. View dashboard | Task appears in tasks section |
| DASH-013 | At-risk alerts | 1. Create deal with old last contact date<br>2. View dashboard | Deal appears in at-risk section |
| DASH-014 | Recent activity | 1. Log an activity<br>2. View dashboard | Activity appears in recent feed |

### 2.3 Quick Actions

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| DASH-020 | Create deal quick action | 1. Click "Create Deal" button<br>2. Fill form<br>3. Submit | Deal created, appears in pipeline |
| DASH-021 | Create contact quick action | 1. Click "Create Contact" button<br>2. Fill form<br>3. Submit | Contact created |
| DASH-022 | Create task quick action | 1. Click "Create Task" button<br>2. Fill form<br>3. Submit | Task created |
| DASH-023 | Log activity quick action | 1. Click "Log Activity" button<br>2. Fill form<br>3. Submit | Activity logged |

---

## 3. Contacts Tests

### 3.1 Contact CRUD

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| CONT-001 | Create contact - all fields | 1. Click "Add Contact"<br>2. Fill all fields (name, email, phone, title, company, status, tags)<br>3. Save | Contact created with all data |
| CONT-002 | Create contact - required only | 1. Click "Add Contact"<br>2. Fill only name<br>3. Save | Contact created |
| CONT-003 | Edit contact | 1. Open contact details<br>2. Click Edit tab<br>3. Modify fields<br>4. Save | Changes saved |
| CONT-004 | Delete contact | 1. Select contact<br>2. Click Delete<br>3. Confirm | Contact removed from list |
| CONT-005 | View contact details | 1. Click on contact row | Details drawer opens with Overview, Activity, Edit tabs |

### 3.2 Contact Search & Filter

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| CONT-010 | Search by name | 1. Type contact name in search<br>2. Wait for results | Matching contacts shown |
| CONT-011 | Search by email | 1. Type email in search | Matching contacts shown |
| CONT-012 | Filter by status | 1. Select status filter (Lead/Prospect/Client) | Only matching status shown |
| CONT-013 | Filter by tags | 1. Select tag filter | Only tagged contacts shown |
| CONT-014 | Filter by lead source | 1. Select lead source filter | Only matching source shown |
| CONT-015 | Combined filters | 1. Apply multiple filters | Results match ALL criteria |
| CONT-016 | Clear filters | 1. Apply filters<br>2. Click clear | All contacts shown |

### 3.3 Contact Bulk Operations

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| CONT-020 | Bulk delete | 1. Select multiple contacts<br>2. Click bulk delete<br>3. Confirm | All selected deleted |
| CONT-021 | Bulk add tags | 1. Select multiple contacts<br>2. Click add tags<br>3. Select tags<br>4. Apply | Tags added to all selected |
| CONT-022 | Bulk assign owner | 1. Select multiple contacts<br>2. Click assign owner<br>3. Select user<br>4. Apply | Owner updated on all selected |

### 3.4 Contact Import

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| CONT-030 | Import valid CSV | 1. Click Import<br>2. Upload valid CSV<br>3. Map columns<br>4. Import | Contacts created from CSV |
| CONT-031 | Import invalid CSV | 1. Click Import<br>2. Upload malformed CSV | Error message shown |
| CONT-032 | Import duplicate emails | 1. Import CSV with existing emails | Duplicates skipped or updated |

### 3.5 Contact Views

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| CONT-040 | Table view | 1. Select table view | Contacts in table format |
| CONT-041 | Grid view | 1. Select grid view | Contacts in card format |
| CONT-042 | Sort by column | 1. Click column header | Contacts sorted by column |
| CONT-043 | Pagination | 1. Have >20 contacts<br>2. Navigate pages | Pagination works correctly |

---

## 4. Accounts Tests

### 4.1 Account CRUD

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| ACCT-001 | Create account - all fields | 1. Switch to Accounts tab<br>2. Click "Add Account"<br>3. Fill all fields<br>4. Save | Account created |
| ACCT-002 | Edit account | 1. Open account details<br>2. Edit fields<br>3. Save | Changes saved |
| ACCT-003 | Delete account | 1. Select account<br>2. Delete<br>3. Confirm | Account removed |
| ACCT-004 | View account details | 1. Click account row | Details drawer with related contacts/deals |

### 4.2 Account-Contact Relationship

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| ACCT-010 | Link contact to account | 1. Edit contact<br>2. Select account<br>3. Save | Contact shows under account |
| ACCT-011 | View account contacts | 1. Open account details | Related contacts listed |
| ACCT-012 | View account deals | 1. Open account details | Related deals listed |

---

## 5. Pipeline Tests

### 5.1 Deal CRUD

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| PIPE-001 | Create deal | 1. Click "New Deal"<br>2. Fill title, value, stage, contact<br>3. Save | Deal appears in pipeline |
| PIPE-002 | Edit deal | 1. Click deal card<br>2. Open Edit tab<br>3. Modify fields<br>4. Save | Changes saved |
| PIPE-003 | Delete deal | 1. Open deal details<br>2. Click Delete<br>3. Confirm | Deal removed from pipeline |
| PIPE-004 | View deal details | 1. Click deal card | Drawer opens with full details |

### 5.2 Pipeline Kanban

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| PIPE-010 | Drag deal between stages | 1. Drag deal card<br>2. Drop on different stage | Deal moves, stage updated |
| PIPE-011 | Stage totals update | 1. Move deal to new stage | Both stage totals recalculate |
| PIPE-012 | Deal card info | 1. View deal card | Shows title, value, contact, owner, probability |
| PIPE-013 | Multiple deals in stage | 1. Create multiple deals in same stage | All deals visible, scrollable |

### 5.3 Close Deal

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| PIPE-020 | Close deal as Won | 1. Click close deal<br>2. Select "Won"<br>3. Select won reason<br>4. Submit | Deal moves to Won tab |
| PIPE-021 | Close deal as Lost | 1. Click close deal<br>2. Select "Lost"<br>3. Select lost reason<br>4. Submit | Deal moves to Lost tab |
| PIPE-022 | Reopen won deal | 1. Go to Won tab<br>2. Open deal<br>3. Click Reopen<br>4. Select stage | Deal returns to pipeline |
| PIPE-023 | Reopen lost deal | 1. Go to Lost tab<br>2. Open deal<br>3. Click Reopen<br>4. Select stage | Deal returns to pipeline |

### 5.4 Pipeline Metrics

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| PIPE-030 | Total pipeline value | 1. Create deals with known values | Total matches sum |
| PIPE-031 | Weighted value | 1. Create deal with 50% probability<br>2. Value = $10,000 | Weighted = $5,000 |
| PIPE-032 | Win rate calculation | 1. Close 3 won, 2 lost | Win rate = 60% |
| PIPE-033 | Active deals count | 1. Count open deals | Metric matches count |

### 5.5 Stage Management (Admin)

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| PIPE-040 | Create new stage | 1. Click "Manage Stages"<br>2. Add stage name, probability, color<br>3. Save | New stage appears in pipeline |
| PIPE-041 | Edit stage | 1. Open stage management<br>2. Edit stage details<br>3. Save | Stage updated |
| PIPE-042 | Delete stage | 1. Delete stage with no deals | Stage removed |
| PIPE-043 | Delete stage with deals | 1. Try to delete stage with deals | Error or move deals prompt |
| PIPE-044 | Reorder stages | 1. Drag stages to reorder | Order persisted |
| PIPE-045 | Set default stage | 1. Mark stage as default | New deals use this stage |

### 5.6 Reason Management (Admin)

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| PIPE-050 | Create won reason | 1. Click "Manage Reasons"<br>2. Add won reason<br>3. Save | Reason available when closing deals |
| PIPE-051 | Create lost reason | 1. Add lost reason | Reason available when closing deals |
| PIPE-052 | Edit reason | 1. Edit existing reason | Changes saved |
| PIPE-053 | Delete reason | 1. Delete unused reason | Reason removed |

---

## 6. Activities Tests

### 6.1 Activity CRUD

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| ACT-001 | Log call activity | 1. Click "Log Activity"<br>2. Select "Call"<br>3. Fill details<br>4. Save | Activity created with call icon |
| ACT-002 | Log email activity | 1. Log activity type "Email" | Activity created with email icon |
| ACT-003 | Log meeting activity | 1. Log activity type "Meeting" | Activity created with meeting icon |
| ACT-004 | Log note activity | 1. Log activity type "Note" | Activity created with note icon |
| ACT-005 | Edit activity | 1. Open activity<br>2. Edit details<br>3. Save | Changes saved |
| ACT-006 | Delete activity | 1. Delete activity<br>2. Confirm | Activity removed |

### 6.2 Activity Linking

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| ACT-010 | Link to contact | 1. Log activity<br>2. Select contact | Activity appears in contact history |
| ACT-011 | Link to account | 1. Log activity<br>2. Select account | Activity appears in account history |
| ACT-012 | Link to deal | 1. Log activity<br>2. Select deal | Activity appears in deal history |

### 6.3 Activity Attributes

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| ACT-020 | Set duration | 1. Log activity with duration | Duration displayed on activity |
| ACT-021 | Set outcome | 1. Log activity<br>2. Select Positive/Negative/Neutral | Outcome badge displayed |
| ACT-022 | Activity timestamp | 1. Log activity | Timestamp shown correctly |

---

## 7. Tasks Tests

### 7.1 Task CRUD

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| TASK-001 | Create task | 1. Click "Create Task"<br>2. Fill title, due date, priority<br>3. Save | Task created |
| TASK-002 | Edit task | 1. Open task<br>2. Edit fields<br>3. Save | Changes saved |
| TASK-003 | Delete task | 1. Delete task<br>2. Confirm | Task removed |
| TASK-004 | Complete task | 1. Click checkbox on task | Task marked complete, moves to completed section |
| TASK-005 | Uncomplete task | 1. Uncheck completed task | Task returns to pending |

### 7.2 Task Properties

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| TASK-010 | High priority | 1. Create task with High priority | Red priority badge |
| TASK-011 | Medium priority | 1. Create task with Medium priority | Yellow priority badge |
| TASK-012 | Low priority | 1. Create task with Low priority | Green priority badge |
| TASK-013 | Assign to user | 1. Create task<br>2. Assign to team member | Assignee shown on task |
| TASK-014 | Link to deal | 1. Create task linked to deal | Task appears in deal details |

### 7.3 Task Grouping

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| TASK-020 | Overdue tasks | 1. Create task with past due date | Task in "Overdue" section |
| TASK-021 | Upcoming tasks | 1. Create task with future due date | Task in "Upcoming" section |
| TASK-022 | Completed tasks | 1. Complete a task | Task in "Completed" section |

---

## 8. Team Activity Tests

### 8.1 Access Control

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| TEAM-001 | Admin access | 1. Sign in as ADMIN<br>2. Navigate to /team-activity | Page loads |
| TEAM-002 | Manager access | 1. Sign in as MANAGER<br>2. Navigate to /team-activity | Page loads |
| TEAM-003 | REP access denied | 1. Sign in as REP<br>2. Navigate to /team-activity | Access denied or redirected |

### 8.2 Team Activity Feed

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| TEAM-010 | View team activities | 1. Open team activity | See activities from team members |
| TEAM-011 | Filter by team member | 1. Select team member filter | Only their activities shown |
| TEAM-012 | Activity summary | 1. View summary section | Correct activity counts |

---

## 9. Pending Approvals Tests

### 9.1 Approval Workflow

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| APPR-001 | View pending items | 1. Navigate to /pending-approvals | List of pending items shown |
| APPR-002 | Approve item (Admin) | 1. Sign in as ADMIN<br>2. Click Approve on item | Item approved, removed from pending |
| APPR-003 | Reject item (Admin) | 1. Sign in as ADMIN<br>2. Click Reject on item | Item rejected, removed from pending |
| APPR-004 | REP cannot approve | 1. Sign in as REP<br>2. View pending approvals | No approve/reject buttons |

---

## 10. Settings Tests

### 10.1 Organization Settings

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SET-001 | Update org name | 1. Go to /settings/organization<br>2. Change name<br>3. Save | Name updated |
| SET-002 | Update timezone | 1. Change timezone<br>2. Save | Timezone updated, times adjusted |
| SET-003 | Update currency | 1. Change currency<br>2. Save | Currency symbol updated throughout |
| SET-004 | Non-admin access denied | 1. Sign in as REP<br>2. Go to /settings/organization | Access denied |

### 10.2 Team Management

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SET-010 | Create team | 1. Go to /settings/teams<br>2. Create new team | Team created |
| SET-011 | Add member to team | 1. Open team<br>2. Add member | Member added |
| SET-012 | Remove member from team | 1. Open team<br>2. Remove member | Member removed |
| SET-013 | Invite new user | 1. Click Invite<br>2. Enter email and role | Invitation sent |
| SET-014 | Change user role | 1. Edit user<br>2. Change role | Role updated |

### 10.3 Role Management

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SET-020 | Create custom role | 1. Go to /settings/roles<br>2. Create role with permissions | Role created |
| SET-021 | Edit role permissions | 1. Edit existing role<br>2. Modify permissions | Permissions updated |
| SET-022 | Delete custom role | 1. Delete role not in use | Role deleted |
| SET-023 | Cannot delete role in use | 1. Try to delete role assigned to users | Error or reassign prompt |

### 10.4 Approval Rules

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SET-030 | Create approval rule | 1. Go to /settings/approval-rules<br>2. Create rule | Rule created |
| SET-031 | Edit approval rule | 1. Edit existing rule | Rule updated |
| SET-032 | Delete approval rule | 1. Delete rule | Rule removed |
| SET-033 | Rule triggers approval | 1. Create rule for deals > $10k<br>2. Close deal > $10k | Approval required |

### 10.5 Playbooks

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SET-040 | Create playbook | 1. Go to /settings/automation/playbooks<br>2. Create playbook | Playbook created |
| SET-041 | Link playbook to stage | 1. Edit playbook<br>2. Associate with stage | Playbook triggers for stage |
| SET-042 | Enable/disable playbook | 1. Toggle playbook status | Status updated |

### 10.6 Task Templates

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SET-050 | Create task template | 1. Go to /settings/automation/task-templates<br>2. Create template | Template created |
| SET-051 | Edit task template | 1. Edit template | Changes saved |
| SET-052 | Delete task template | 1. Delete template | Template removed |

---

## 11. Cross-Feature Tests

### 11.1 Data Relationships

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| CROSS-001 | Contact with deals | 1. Create contact<br>2. Create deal linked to contact<br>3. View contact | Deal shown in contact details |
| CROSS-002 | Account with contacts & deals | 1. Create account<br>2. Link contacts and deals<br>3. View account | All relationships shown |
| CROSS-003 | Deal with activities | 1. Create deal<br>2. Log activities on deal<br>3. View deal | Activities in timeline |
| CROSS-004 | Deal with tasks | 1. Create deal<br>2. Create tasks on deal<br>3. View deal | Tasks shown in deal |

### 11.2 Data Consistency

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| CROSS-010 | Delete contact with deals | 1. Try to delete contact linked to deals | Warning or cascade behavior |
| CROSS-011 | Delete account with contacts | 1. Try to delete account with contacts | Warning or cascade behavior |
| CROSS-012 | Metrics after deletion | 1. Delete deal<br>2. Check dashboard metrics | Metrics recalculated |

### 11.3 Real-time Updates

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| CROSS-020 | Create deal updates pipeline | 1. Create deal | Pipeline shows new deal without refresh |
| CROSS-021 | Move deal updates metrics | 1. Move deal to new stage | Stage totals update immediately |
| CROSS-022 | Complete task updates count | 1. Complete task | Task counts update |

---

## 12. Performance Tests

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| PERF-001 | Dashboard load time | 1. Navigate to dashboard<br>2. Measure load time | < 3 seconds |
| PERF-002 | Pipeline load time | 1. Navigate to pipeline with 50+ deals<br>2. Measure load time | < 3 seconds |
| PERF-003 | Contacts list load | 1. Load contacts with 100+ records | < 2 seconds |
| PERF-004 | Search response time | 1. Type in search<br>2. Measure results appearance | < 500ms after typing stops |
| PERF-005 | Drag-drop responsiveness | 1. Drag deal between stages | Smooth animation, no lag |
| PERF-006 | Modal open time | 1. Click to open any modal | < 200ms |
| PERF-007 | Form submission | 1. Submit any form | < 2 seconds to complete |

---

## 13. Security Tests

### 13.1 Authentication Security

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SEC-001 | Protected routes | 1. Sign out<br>2. Try to access /dashboard directly | Redirected to /signin |
| SEC-002 | Token expiration | 1. Wait for token expiry<br>2. Try to make API call | Redirected to login or token refreshed |
| SEC-003 | Invalid token | 1. Modify token in storage<br>2. Try to access app | Rejected, redirected to login |

### 13.2 Authorization Security

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SEC-010 | REP cannot access admin routes | 1. Sign in as REP<br>2. Navigate to /settings/roles | Access denied |
| SEC-011 | Cross-org data isolation | 1. Sign in to Org A<br>2. Try to access Org B data via API | 403 Forbidden |
| SEC-012 | REP cannot see other users' data | 1. Sign in as REP<br>2. Try to view another user's contacts | Only own data visible |

### 13.3 Input Validation

| Test ID | Test Case | Steps | Expected Result |
|---------|-----------|-------|-----------------|
| SEC-020 | XSS prevention | 1. Enter `<script>alert('xss')</script>` in name field<br>2. Save and view | Script not executed, escaped |
| SEC-021 | SQL injection prevention | 1. Enter `'; DROP TABLE users; --` in search<br>2. Submit | Query fails safely, no damage |
| SEC-022 | Large input handling | 1. Enter very long string (10000 chars)<br>2. Submit | Validation error or truncation |

---

## Test Execution Checklist

### Pre-Release Checklist

- [ ] All AUTH tests pass
- [ ] All DASH tests pass
- [ ] All CONT tests pass
- [ ] All ACCT tests pass
- [ ] All PIPE tests pass
- [ ] All ACT tests pass
- [ ] All TASK tests pass
- [ ] All TEAM tests pass
- [ ] All APPR tests pass
- [ ] All SET tests pass
- [ ] All CROSS tests pass
- [ ] All PERF tests pass
- [ ] All SEC tests pass

### Sign-off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| QA Lead | | | |
| Dev Lead | | | |
| Product Owner | | | |

---

## Appendix

### A. API Endpoints Reference

| Category | Endpoint | Method | Description |
|----------|----------|--------|-------------|
| Auth | `/auth/register` | POST | User registration |
| Auth | `/auth/login` | POST | User login |
| Contacts | `/contacts` | GET | List contacts |
| Contacts | `/contacts` | POST | Create contact |
| Contacts | `/contacts/:id` | PATCH | Update contact |
| Contacts | `/contacts/:id` | DELETE | Delete contact |
| Accounts | `/accounts` | GET | List accounts |
| Accounts | `/accounts` | POST | Create account |
| Deals | `/deals` | GET | List deals |
| Deals | `/deals/pipeline` | GET | Get pipeline view |
| Deals | `/deals/:id/close` | POST | Close deal |
| Deals | `/deals/:id/reopen` | POST | Reopen deal |
| Deal Stages | `/deal-stages` | GET | List stages |
| Deal Stages | `/deal-stages/reorder` | POST | Reorder stages |
| Activities | `/activities` | GET | List activities |
| Activities | `/activities` | POST | Log activity |
| Tasks | `/tasks` | GET | List tasks |
| Tasks | `/tasks/:id/complete` | POST | Complete task |
| Dashboard | `/dashboard` | GET | Dashboard data |
| Teams | `/teams` | GET | List teams |
| Users | `/users/invite` | POST | Invite user |
| Roles | `/roles` | GET | List roles |

### B. Test Data Templates

**Contact CSV Template:**
```csv
name,email,phone,title,company,status
John Doe,john@example.com,555-0100,CEO,Acme Inc,Lead
Jane Smith,jane@example.com,555-0101,CTO,Tech Corp,Prospect
```

**Deal Test Data:**
```json
{
  "title": "Test Deal",
  "value": 10000,
  "stageId": "stage-uuid",
  "contactId": "contact-uuid",
  "expectedCloseDate": "2026-02-01"
}
```

---

*Document Version: 1.0*
*Last Updated: 2026-01-11*
*Author: Claude Code*
