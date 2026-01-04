# Data Model

## Entities

### User
Sales reps, managers, and admins who use the CRM with different permission levels and responsibilities.

### Organization
The company using SalesRM, with settings like timezone, currency, default pipeline stages, and branding.

### Team
Groups of users organized for manager visibility, data access, and assignment purposes.

### Contact
Individual people in your sales database including leads, prospects, and clients with contact information and history.

### Account
Companies or organizations that contacts belong to, representing potential or existing customer businesses.

### Lead Source
Tracks where contacts and deals originate from (referral, website, cold outreach, trade show, etc.) for conversion analytics.

### Tag
Labels for organizing and categorizing contacts, deals, and other records with flexible filtering.

### Deal
Sales opportunities moving through the pipeline with value, stage, probability, and tracking information.

### Deal Stage
Configurable pipeline stages with associated probabilities (e.g., Prospect 10%, Qualified 25%, Proposal 50%, Negotiation 75%).

### Lost/Won Reason
Categorized reasons why deals close successfully or are lost, used for analyzing patterns and improving win rates.

### Activity
Logged interactions with contacts and accounts including calls, meetings, emails, and notes with timestamps and outcomes.

### Task
To-dos and follow-ups with due dates, assignees, priorities, and links to related contacts, accounts, or deals.

### Template
Reusable templates for recurring tasks or activities (weekly check-ins, monthly reviews, onboarding sequences).

### Reminder
Scheduled notifications for tasks, touchpoints, and overdue items sent via email or in-app.

### Touchpoint
Specialized client check-ins for post-sale relationship management (QBRs, check-ins, support calls, training sessions).

### Health Score
Client health tracking metric (1-5 stars) indicating relationship strength and account risk level.

### Feedback
Customer feedback items including feature requests, bugs, compliments, and questions with priority and status tracking.

### Comment
Threaded discussions on feedback items with @mentions for collaboration and resolution tracking.

### Client Portal Update
Messages, project updates, and milestones shared with clients through the portal for transparency and engagement.

### Portal Access
Client portal invitations and access permissions for contacts to view their updates and information.

### Attachment
Files and documents uploaded to contacts, accounts, deals, or feedback items for reference and context.

### Email Thread
Email conversations tracked separately from general activities for detailed communication history.

### Notification
In-app notifications for task assignments, @mentions, overdue items, and system alerts.

### Saved Filter
Bookmarked report views with custom filters and sort preferences saved by users for quick access.

### Import
CSV import records tracking status, field mappings, and results for bulk data uploads.

### Audit Log
System log tracking who changed what and when for accountability and compliance.

## Relationships

- User belongs to Organization
- User belongs to Team (optional)
- Team belongs to Organization
- Contact belongs to Account (optional)
- Contact has Lead Source
- Contact has many Tags
- Contact has many Activities
- Contact has many Tasks
- Contact has many Deals
- Contact can have Portal Access
- Account belongs to Organization
- Account has User as owner
- Account has many Contacts
- Account has many Deals
- Account has many Activities
- Account has many Touchpoints
- Account has Health Score
- Account has many Client Portal Updates
- Account has many Tags
- Deal belongs to Contact (required)
- Deal belongs to Account (required)
- Deal has Deal Stage
- Deal has User as owner
- Deal has Lead Source
- Deal can have Lost/Won Reason (when closed)
- Deal has many Activities
- Deal has many Tasks
- Deal has many Tags
- Deal Stage belongs to Organization
- Activity belongs to User (creator)
- Activity links to Contact, Account, and/or Deal
- Task belongs to User (assignee)
- Task links to Contact, Account, and/or Deal
- Task can be created from Template
- Template belongs to Organization
- Touchpoint is a specialized type of Activity
- Touchpoint belongs to Account
- Touchpoint updates Health Score
- Feedback belongs to Contact (required)
- Feedback can belong to Account (optional)
- Feedback has User as assignee
- Feedback has many Comments
- Comment belongs to Feedback
- Comment belongs to User (author)
- Portal Access belongs to Contact
- Portal Access grants access to Account information
- Client Portal Update belongs to Account
- Attachment belongs to Contact, Account, Deal, or Feedback
- Email Thread belongs to Contact, Account, or Deal
- Notification belongs to User
- Saved Filter belongs to User
- Import belongs to User
- Reminder belongs to Task or Touchpoint
- Audit Log tracks changes to any entity
- Tag can be applied to Contact, Deal, or Account
- Lead Source can be assigned to Contact or Deal
