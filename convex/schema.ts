import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

// ============================================
// ENUMS (as string literals in Convex)
// ============================================

export const userRole = v.union(
  v.literal("ADMIN"),
  v.literal("MANAGER"),
  v.literal("REP")
);

// Plan tiers for billing
export const planTier = v.union(
  v.literal("STARTER"),
  v.literal("PRO"),
  v.literal("PREMIUM")
);

// Subscription status for billing
export const subscriptionStatus = v.union(
  v.literal("TRIALING"),
  v.literal("ACTIVE"),
  v.literal("PAST_DUE"),
  v.literal("CANCELED"),
  v.literal("EXPIRED")
);

// Billing event types for webhook audit
export const billingEventType = v.union(
  v.literal("checkout.completed"),
  v.literal("subscription.active"),
  v.literal("subscription.paid"),
  v.literal("subscription.canceled"),
  v.literal("subscription.expired"),
  v.literal("subscription.trialing"),
  v.literal("subscription.update"),
  v.literal("subscription.paused"),
  v.literal("refund.created"),
  v.literal("dispute.created")
);

export const organizationStatus = v.union(
  v.literal("ACTIVE"),
  v.literal("SUSPENDED"),
  v.literal("CANCELLED")
);

export const contactStatus = v.union(
  v.literal("LEAD"),
  v.literal("PROSPECT"),
  v.literal("CLIENT"),
  v.literal("INACTIVE")
);

export const dealStatus = v.union(
  v.literal("OPEN"),
  v.literal("WON"),
  v.literal("LOST")
);

export const temperature = v.union(
  v.literal("HOT"),
  v.literal("WARM"),
  v.literal("COLD")
);

export const priority = v.union(
  v.literal("HIGH"),
  v.literal("MEDIUM"),
  v.literal("LOW")
);

export const activityType = v.union(
  v.literal("CALL"),
  v.literal("EMAIL"),
  v.literal("MEETING"),
  v.literal("NOTE"),
  v.literal("STAGE_CHANGE"),
  v.literal("VALUE_CHANGE"),
  v.literal("DEAL_WON"),
  v.literal("DEAL_LOST"),
  v.literal("DEAL_CREATED"),
  v.literal("STATUS_CHANGE"),
  v.literal("DEAL_REOPENED"),
  // Lead-specific activity types
  v.literal("LEAD_CREATED"),
  v.literal("LEAD_SNOOZED"),
  v.literal("LEAD_LOST"),
  v.literal("LEAD_CONVERTED_TO_CONTACT"),
  v.literal("LEAD_CONVERTED_TO_DEAL"),
  v.literal("BULK_IMPORT"),
  v.literal("TASK_CREATED")
);

// Call outcome for logging call results
export const callOutcome = v.union(
  v.literal("CONNECTED"),
  v.literal("VOICEMAIL"),
  v.literal("NO_ANSWER"),
  v.literal("BUSY"),
  v.literal("WRONG_NUMBER"),
  v.literal("CALLBACK_REQUESTED")
);

// Lost reasons for leads
export const lostReason = v.union(
  v.literal("NOT_SUITABLE"),
  v.literal("BAD_TIMING"),
  v.literal("COMPETITOR"),
  v.literal("BUDGET"),
  v.literal("NO_RESPONSE"),
  v.literal("NOT_INTERESTED"),
  v.literal("DUPLICATE"),
  v.literal("INVALID_CONTACT"),
  v.literal("OTHER")
);

export const outcome = v.union(
  v.literal("POSITIVE"),
  v.literal("NEUTRAL"),
  v.literal("NEGATIVE")
);

export const taskStatus = v.union(
  v.literal("TODO"),
  v.literal("IN_PROGRESS"),
  v.literal("COMPLETED")
);

export const feedbackStatus = v.union(
  v.literal("OPEN"),
  v.literal("IN_PROGRESS"),
  v.literal("RESOLVED"),
  v.literal("CLOSED")
);

export const feedbackPriority = v.union(
  v.literal("LOW"),
  v.literal("MEDIUM"),
  v.literal("HIGH"),
  v.literal("URGENT")
);

export const feedbackType = v.union(
  v.literal("FEATURE_REQUEST"),
  v.literal("BUG"),
  v.literal("COMPLIMENT"),
  v.literal("QUESTION")
);

export const notificationType = v.union(
  v.literal("TASK_ASSIGNED"),
  v.literal("TASK_OVERDUE"),
  v.literal("MENTION"),
  v.literal("DEAL_WON"),
  v.literal("DEAL_LOST"),
  v.literal("SYSTEM_ALERT"),
  v.literal("TASK_CREATED"),
  v.literal("TASK_DUE_SOON"),
  v.literal("TASK_ESCALATED"),
  v.literal("MANAGER_ALERT"),
  v.literal("DEAL_AT_RISK"),
  v.literal("APPROVAL_REQUESTED"),
  v.literal("APPROVAL_GRANTED"),
  v.literal("APPROVAL_REJECTED"),
  v.literal("TEAM_ACTIVITY")
);

export const triggerType = v.union(
  v.literal("TIME_BASED"),
  v.literal("EVENT_BASED"),
  v.literal("KEYWORD")
);

export const touchpointType = v.union(
  v.literal("QBR"),
  v.literal("CHECK_IN"),
  v.literal("SUPPORT_CALL"),
  v.literal("TRAINING"),
  v.literal("REVIEW")
);

export const importStatus = v.union(
  v.literal("PENDING"),
  v.literal("PROCESSING"),
  v.literal("COMPLETED"),
  v.literal("FAILED")
);

export const approvalEntity = v.union(
  v.literal("CONTACT"),
  v.literal("ACCOUNT"),
  v.literal("DEAL"),
  v.literal("ACTIVITY")
);

export const approvalAction = v.union(
  v.literal("CREATE"),
  v.literal("UPDATE"),
  v.literal("DELETE")
);

export const approvalStatus = v.union(
  v.literal("PENDING"),
  v.literal("APPROVED"),
  v.literal("REJECTED"),
  v.literal("EXPIRED"),
  v.literal("CANCELLED")
);

export const invitationStatus = v.union(
  v.literal("PENDING"),
  v.literal("ACCEPTED"),
  v.literal("EXPIRED"),
  v.literal("REVOKED")
);

export const leadStatus = v.union(
  v.literal("ACTIVE"),
  v.literal("CONVERTED"),
  v.literal("LOST")
);

export const formFieldType = v.union(
  v.literal("TEXT"),
  v.literal("EMAIL"),
  v.literal("PHONE"),
  v.literal("NUMBER"),
  v.literal("CURRENCY"),
  v.literal("SELECT"),
  v.literal("MULTI_SELECT"),
  v.literal("CHECKBOX"),
  v.literal("RADIO"),
  v.literal("DATE"),
  v.literal("DATETIME"),
  v.literal("TEXTAREA"),
  v.literal("FILE"),
  v.literal("URL"),
  v.literal("RATING"),
  v.literal("HIDDEN")
);

export const sequenceTrigger = v.union(
  v.literal("MANUAL"),
  v.literal("STAGE_CHANGE"),
  v.literal("TAG_ADDED"),
  v.literal("SCORE_THRESHOLD")
);

export const sequenceStatus = v.union(
  v.literal("ACTIVE"),
  v.literal("COMPLETED"),
  v.literal("PAUSED"),
  v.literal("CANCELLED")
);

export const stepStatus = v.union(
  v.literal("PENDING"),
  v.literal("SENT"),
  v.literal("FAILED"),
  v.literal("SKIPPED")
);

// ============================================
// SCHEMA DEFINITION
// ============================================

export default defineSchema({
  // Convex Auth tables (authSessions, authAccounts, authRefreshTokens,
  // authVerificationCodes, authVerifiers, authRateLimits)
  ...authTables,

  // ============================================
  // CORE ORGANIZATION & USER TABLES
  // ============================================

  organizations: defineTable({
    name: v.string(),
    timezone: v.optional(v.string()),
    currency: v.optional(v.string()),
    dateFormat: v.optional(v.string()),
    status: organizationStatus,
    logoUrl: v.optional(v.string()),
    billingEmail: v.optional(v.string()),
    isLocked: v.optional(v.boolean()),
    lockedAt: v.optional(v.number()),
    lockReason: v.optional(v.string()),
    plan: v.optional(v.string()),
    userLimit: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),

  roles: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    isDefault: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_name", ["organizationId", "name"]),

  rolePermissions: defineTable({
    roleId: v.id("roles"),
    permission: v.string(),
    scope: v.string(), // "own" | "team" | "all"
  })
    .index("by_role", ["roleId"])
    .index("by_role_permission", ["roleId", "permission"]),

  users: defineTable({
    // --- Convex Auth fields ---
    // name is required in our app (not optional like auth default)
    image: v.optional(v.string()),
    // email is required in our app (not optional like auth default)
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),

    // --- App-specific fields ---
    organizationId: v.id("organizations"),
    teamId: v.optional(v.id("teams")),
    email: v.string(),
    passwordHash: v.optional(v.string()), // kept temporarily for data migration
    name: v.string(),
    role: userRole,
    customRoleId: v.optional(v.id("roles")),
    isOwner: v.boolean(),
    avatarUrl: v.optional(v.string()),
    lastLoginAt: v.optional(v.number()),
    hasCompletedOnboarding: v.optional(v.boolean()),
    tokenVersion: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    // Auth library indexes
    .index("email", ["email"])
    .index("phone", ["phone"])
    // App indexes
    .index("by_organization", ["organizationId"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_organization_team", ["organizationId", "teamId"]),

  /**
   * One-time email codes for the Plato quotation builder, which has no user
   * list of its own and verifies identity here. Rows are short-lived and
   * single-use; see convex/integrations/quotesAuth.ts.
   */
  quoteAuthCodes: defineTable({
    email: v.string(),
    codeHash: v.string(),
    expiresAt: v.number(),
    attempts: v.number(),
    consumedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_email_created", ["email", "createdAt"])
    .index("by_expires", ["expiresAt"]),

  sessions: defineTable({
    userId: v.id("users"),
    refreshToken: v.string(),
    expiresAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_refresh_token", ["refreshToken"])
    .index("by_expires", ["expiresAt"]),

  passwordResets: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    email: v.string(),
    token: v.string(),
    expiresAt: v.number(),
    usedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_token", ["token"])
    .index("by_user", ["userId"])
    .index("by_email", ["email"])
    .index("by_expires", ["expiresAt"]),

  oauthProviders: defineTable({
    userId: v.id("users"),
    provider: v.string(),
    providerId: v.string(),
    email: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_provider", ["provider", "providerId"]),

  // ============================================
  // TEAM MANAGEMENT
  // ============================================

  teams: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    managerId: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_manager", ["managerId"]),

  // ============================================
  // CRM CORE ENTITIES
  // ============================================

  contacts: defineTable({
    organizationId: v.id("organizations"),
    accountId: v.optional(v.id("accounts")),
    ownerId: v.id("users"),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    title: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    status: contactStatus,
    leadSourceId: v.optional(v.id("leadSources")),
    isPrimary: v.boolean(),
    linkedinUrl: v.optional(v.string()),
    twitterUrl: v.optional(v.string()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    createdBy: v.id("users"),
    updatedBy: v.id("users"),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_organization_owner", ["organizationId", "ownerId"])
    .index("by_organization_account", ["organizationId", "accountId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_organization_created", ["organizationId", "createdAt"])
    .index("by_email", ["email"]),

  accounts: defineTable({
    organizationId: v.id("organizations"),
    ownerId: v.id("users"),
    name: v.string(),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
    phone: v.optional(v.string()),
    addressStreet: v.optional(v.string()),
    addressCity: v.optional(v.string()),
    addressState: v.optional(v.string()),
    addressZip: v.optional(v.string()),
    addressCountry: v.optional(v.string()),
    employeeCount: v.optional(v.number()),
    annualRevenue: v.optional(v.number()),
    healthScore: v.optional(v.number()),
    healthScoreUpdatedAt: v.optional(v.number()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    createdBy: v.id("users"),
    updatedBy: v.id("users"),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_updated", ["organizationId", "updatedAt"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_organization_owner", ["organizationId", "ownerId"])
    .index("by_organization_health", ["organizationId", "healthScore"])
    .index("by_name", ["name"]),

  leadSources: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    type: v.string(),
    createdAt: v.number(),
  }).index("by_organization", ["organizationId"]),

  // ============================================
  // TAGS SYSTEM
  // ============================================

  tags: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    color: v.string(),
    createdAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_name", ["organizationId", "name"]),

  contactTags: defineTable({
    contactId: v.id("contacts"),
    tagId: v.id("tags"),
  })
    .index("by_contact", ["contactId"])
    .index("by_tag", ["tagId"]),

  accountTags: defineTable({
    accountId: v.id("accounts"),
    tagId: v.id("tags"),
  })
    .index("by_account", ["accountId"])
    .index("by_tag", ["tagId"]),

  dealTags: defineTable({
    dealId: v.id("deals"),
    tagId: v.id("tags"),
  })
    .index("by_deal", ["dealId"])
    .index("by_tag", ["tagId"]),

  leadTags: defineTable({
    leadId: v.id("leads"),
    tagId: v.id("tags"),
  })
    .index("by_lead", ["leadId"])
    .index("by_tag", ["tagId"]),

  // ============================================
  // DEALS & PIPELINE
  // ============================================

  dealStages: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    probability: v.number(),
    order: v.number(),
    color: v.string(),
    isDefault: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_updated", ["organizationId", "updatedAt"])
    .index("by_organization_order", ["organizationId", "order"]),

  deals: defineTable({
    organizationId: v.id("organizations"),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    ownerId: v.id("users"),
    stageId: v.id("dealStages"),
    leadSourceId: v.optional(v.id("leadSources")),
    reasonId: v.optional(v.id("dealReasons")),
    name: v.string(),
    value: v.number(),
    currency: v.string(),
    probability: v.number(),
    weightedValue: v.number(),
    expectedCloseDate: v.optional(v.number()),
    actualCloseDate: v.optional(v.number()),
    closedAt: v.optional(v.number()),
    status: dealStatus,
    temperature: temperature,
    priority: priority,
    position: v.optional(v.number()),
    lastActivityAt: v.optional(v.number()),
    description: v.optional(v.string()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    createdBy: v.id("users"),
    updatedBy: v.id("users"),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_updated", ["organizationId", "updatedAt"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_organization_owner", ["organizationId", "ownerId"])
    .index("by_organization_stage", ["organizationId", "stageId"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_expected_close", ["expectedCloseDate"])
    .index("by_name", ["name"]),

  dealReasons: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    type: v.union(v.literal("WON"), v.literal("LOST")),
    category: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_type", ["organizationId", "type"]),

  // ============================================
  // ACTIVITIES & TASKS
  // ============================================

  activities: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    type: activityType,
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    leadId: v.optional(v.id("leads")),
    subject: v.string(),
    description: v.optional(v.string()),
    outcome: v.optional(outcome),
    callOutcome: v.optional(callOutcome),
    duration: v.optional(v.number()),
    occurredAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
    deletedAt: v.optional(v.number()),
    editedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_organization_contact", ["organizationId", "contactId"])
    .index("by_organization_account", ["organizationId", "accountId"])
    .index("by_organization_deal", ["organizationId", "dealId"])
    .index("by_organization_lead", ["organizationId", "leadId"])
    .index("by_organization_occurred", ["organizationId", "occurredAt"])
    .index("by_user_occurred", ["userId", "occurredAt"]),

  tasks: defineTable({
    organizationId: v.id("organizations"),
    assigneeId: v.id("users"),
    createdById: v.id("users"),
    templateId: v.optional(v.id("templates")),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    leadId: v.optional(v.id("leads")),
    title: v.string(),
    description: v.optional(v.string()),
    dueDate: v.optional(v.number()),
    priority: priority,
    status: taskStatus,
    completedAt: v.optional(v.number()),
    reminderSent: v.boolean(),
    escalationLevel: v.number(),
    lastEscalatedAt: v.optional(v.number()),
    skippedReason: v.optional(v.string()),
    snoozedUntil: v.optional(v.number()),
    sourceId: v.optional(v.string()),
    sourceType: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_assignee", ["organizationId", "assigneeId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_organization_due", ["organizationId", "dueDate"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_organization_lead", ["organizationId", "leadId"]),

  templates: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    type: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    defaultPriority: priority,
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_organization", ["organizationId"]),

  taskTemplates: defineTable({
    organizationId: v.id("organizations"),
    title: v.string(),
    description: v.optional(v.string()),
    defaultPriority: priority,
    defaultDuration: v.optional(v.number()),
    createdById: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_organization", ["organizationId"]),

  // ============================================
  // PLAYBOOKS & AUTOMATION
  // ============================================

  playbooks: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    isActive: v.boolean(),
    createdById: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_active", ["organizationId", "isActive"]),

  playbookStageConfigs: defineTable({
    playbookId: v.id("playbooks"),
    dealStageId: v.id("dealStages"),
    order: v.number(),
  })
    .index("by_playbook", ["playbookId"])
    .index("by_playbook_order", ["playbookId", "order"]),

  playbookSteps: defineTable({
    stageConfigId: v.id("playbookStageConfigs"),
    taskTemplateId: v.id("taskTemplates"),
    order: v.number(),
    dueOffsetMinutes: v.number(),
    relativeTo: v.string(),
  })
    .index("by_stage_config", ["stageConfigId"])
    .index("by_stage_config_order", ["stageConfigId", "order"]),

  triggerRules: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    triggerType: triggerType,
    conditions: v.any(),
    taskTemplateId: v.id("taskTemplates"),
    priorityOverride: v.optional(priority),
    dueOffsetMinutes: v.number(),
    isEnabled: v.boolean(),
    createdById: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_enabled", ["organizationId", "isEnabled"]),

  escalationPolicies: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    thresholds: v.any(),
    isDefault: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_organization", ["organizationId"]),

  // ============================================
  // REMINDERS & TOUCHPOINTS
  // ============================================

  reminders: defineTable({
    taskId: v.optional(v.id("tasks")),
    touchpointId: v.optional(v.id("touchpoints")),
    sendAt: v.number(),
    sent: v.boolean(),
    sentAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_task", ["taskId"])
    .index("by_touchpoint", ["touchpointId"])
    .index("by_send_at", ["sendAt", "sent"]),

  touchpoints: defineTable({
    organizationId: v.id("organizations"),
    accountId: v.id("accounts"),
    userId: v.id("users"),
    type: touchpointType,
    subject: v.string(),
    description: v.string(),
    scheduledAt: v.optional(v.number()),
    occurredAt: v.optional(v.number()),
    outcome: v.optional(outcome),
    createdAt: v.number(),
    updatedAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_account", ["organizationId", "accountId"])
    .index("by_scheduled", ["scheduledAt"]),

  // ============================================
  // FEEDBACK SYSTEM
  // ============================================

  feedback: defineTable({
    organizationId: v.id("organizations"),
    contactId: v.id("contacts"),
    accountId: v.optional(v.id("accounts")),
    assigneeId: v.optional(v.id("users")),
    type: feedbackType,
    title: v.string(),
    description: v.string(),
    priority: feedbackPriority,
    status: feedbackStatus,
    createdAt: v.number(),
    updatedAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_organization_assignee", ["organizationId", "assigneeId"]),

  comments: defineTable({
    feedbackId: v.id("feedback"),
    userId: v.id("users"),
    content: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_feedback", ["feedbackId"])
    .index("by_feedback_created", ["feedbackId", "createdAt"]),

  // ============================================
  // CLIENT PORTAL
  // ============================================

  clientPortalUpdates: defineTable({
    organizationId: v.id("organizations"),
    accountId: v.id("accounts"),
    title: v.string(),
    message: v.string(),
    isMilestone: v.boolean(),
    publishedAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_account", ["accountId"]),

  portalAccess: defineTable({
    contactId: v.id("contacts"),
    token: v.string(),
    expiresAt: v.optional(v.number()),
    isActive: v.boolean(),
    lastAccessAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_contact", ["contactId"])
    .index("by_token", ["token"]),

  // ============================================
  // ATTACHMENTS & FILES
  // ============================================

  attachments: defineTable({
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    feedbackId: v.optional(v.id("feedback")),
    filename: v.string(),
    fileUrl: v.string(),
    storageId: v.optional(v.id("_storage")),
    fileSize: v.number(),
    mimeType: v.string(),
    uploadedBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_contact", ["contactId"])
    .index("by_account", ["accountId"])
    .index("by_deal", ["dealId"])
    .index("by_feedback", ["feedbackId"]),

  // ============================================
  // EMAIL
  // ============================================

  emailThreads: defineTable({
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    subject: v.string(),
    snippet: v.optional(v.string()),
    threadId: v.string(),
    lastMessageAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_contact", ["contactId"])
    .index("by_account", ["accountId"])
    .index("by_deal", ["dealId"])
    .index("by_thread_id", ["threadId"]),

  // ============================================
  // NOTIFICATIONS
  // ============================================

  notifications: defineTable({
    userId: v.id("users"),
    type: notificationType,
    title: v.string(),
    message: v.string(),
    link: v.optional(v.string()),
    isRead: v.boolean(),
    readAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_read", ["userId", "isRead"])
    .index("by_user_created", ["userId", "createdAt"]),

  // ============================================
  // SAVED FILTERS & IMPORTS
  // ============================================

  savedFilters: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    name: v.string(),
    entityType: v.string(),
    filters: v.any(),
    sortBy: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_user", ["userId"])
    .index("by_user_entity", ["userId", "entityType"]),

  imports: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    entityType: v.string(),
    filename: v.string(),
    fileUrl: v.string(),
    storageId: v.optional(v.id("_storage")),
    status: importStatus,
    totalRows: v.optional(v.number()),
    successRows: v.optional(v.number()),
    errorRows: v.optional(v.number()),
    errorLog: v.optional(v.any()),
    fieldMapping: v.optional(v.any()),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_user", ["userId"])
    .index("by_user_status", ["userId", "status"]),

  // ============================================
  // AUDIT LOGS
  // ============================================

  auditLogs: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    action: v.string(),
    entityType: v.string(),
    entityId: v.string(),
    changes: v.optional(v.any()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_created", ["organizationId", "createdAt"])
    .index("by_organization_entity", ["organizationId", "entityType", "entityId"])
    .index("by_user", ["userId"]),

  // ============================================
  // APPROVAL SYSTEM
  // ============================================

  approvalRules: defineTable({
    organizationId: v.id("organizations"),
    teamId: v.optional(v.id("teams")),
    name: v.string(),
    entityType: approvalEntity,
    actionType: approvalAction,
    conditions: v.optional(v.any()),
    isEnabled: v.boolean(),
    createdById: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_enabled", ["organizationId", "isEnabled"])
    .index("by_team", ["teamId"]),

  pendingApprovals: defineTable({
    organizationId: v.id("organizations"),
    approvalRuleId: v.id("approvalRules"),
    requesterId: v.id("users"),
    approverId: v.optional(v.id("users")),
    entityType: approvalEntity,
    entityId: v.optional(v.string()),
    actionType: approvalAction,
    payload: v.any(),
    previousData: v.optional(v.any()),
    status: approvalStatus,
    reviewedAt: v.optional(v.number()),
    reviewNote: v.optional(v.string()),
    expiresAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_requester", ["requesterId"])
    .index("by_approver", ["approverId"])
    .index("by_entity", ["entityType", "entityId"]),

  // ============================================
  // INVITATIONS
  // ============================================

  invitations: defineTable({
    organizationId: v.id("organizations"),
    email: v.string(),
    name: v.optional(v.string()),
    role: userRole,
    customRoleId: v.optional(v.id("roles")),
    teamId: v.optional(v.id("teams")),
    token: v.string(),
    status: invitationStatus,
    invitedById: v.id("users"),
    expiresAt: v.number(),
    acceptedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_email", ["email"])
    .index("by_token", ["token"]),

  // ============================================
  // LEAD MANAGEMENT
  // ============================================

  leadLists: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    color: v.string(),
    icon: v.optional(v.string()),
    isDefault: v.boolean(),
    defaultOwnerId: v.optional(v.id("users")),
    defaultTeamId: v.optional(v.id("teams")),
    useCustomStages: v.boolean(),
    customScoringRules: v.optional(v.any()),
    customFields: v.optional(v.array(v.object({
      key: v.string(),
      label: v.string(),
      type: v.string(),
      required: v.boolean(),
      options: v.optional(v.array(v.string())),
    }))),
    order: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_organization_order", ["organizationId", "order"]),

  leadStages: defineTable({
    organizationId: v.id("organizations"),
    listId: v.optional(v.id("leadLists")),
    name: v.string(),
    description: v.optional(v.string()),
    order: v.number(),
    color: v.string(),
    isDefault: v.boolean(),
    isConvertible: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_order", ["organizationId", "order"])
    .index("by_list", ["listId"])
    .index("by_list_order", ["listId", "order"]),

  leads: defineTable({
    organizationId: v.id("organizations"),
    listId: v.optional(v.id("leadLists")),
    stageId: v.id("leadStages"),
    ownerId: v.optional(v.id("users")),
    leadSourceId: v.optional(v.id("leadSources")),
    formId: v.optional(v.id("forms")),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    website: v.optional(v.string()),
    score: v.number(),
    status: leadStatus,
    temperature: temperature,
    priority: priority,
    customFields: v.optional(v.any()),
    notes: v.optional(v.string()),
    utmSource: v.optional(v.string()),
    utmMedium: v.optional(v.string()),
    utmCampaign: v.optional(v.string()),
    utmContent: v.optional(v.string()),
    utmTerm: v.optional(v.string()),
    referrer: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    convertedAt: v.optional(v.number()),
    convertedToContactId: v.optional(v.id("contacts")),
    convertedToDealId: v.optional(v.id("deals")),
    lostReason: v.optional(lostReason),
    lostReasonOther: v.optional(v.string()),
    lostAt: v.optional(v.number()),
    snoozeUntil: v.optional(v.number()),
    snoozeReason: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_updated", ["organizationId", "updatedAt"])
    .index("by_organization_deleted", ["organizationId", "deletedAt"])
    .index("by_organization_stage", ["organizationId", "stageId"])
    .index("by_organization_owner", ["organizationId", "ownerId"])
    .index("by_organization_score", ["organizationId", "score"])
    .index("by_organization_list", ["organizationId", "listId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_organization_snoozed", ["organizationId", "snoozeUntil"])
    .index("by_list", ["listId"])
    .index("by_email", ["email"]),

  // ============================================
  // FORMS SYSTEM
  // ============================================

  forms: defineTable({
    organizationId: v.id("organizations"),
    listId: v.optional(v.id("leadLists")),
    stageId: v.optional(v.id("leadStages")),
    name: v.string(),
    description: v.optional(v.string()),
    slug: v.string(),
    isActive: v.boolean(),
    isPublic: v.boolean(),
    submitButtonText: v.string(),
    successMessage: v.optional(v.string()),
    successRedirectUrl: v.optional(v.string()),
    defaultOwnerId: v.optional(v.id("users")),
    defaultTeamId: v.optional(v.id("teams")),
    primaryColor: v.string(),
    backgroundColor: v.string(),
    logoUrl: v.optional(v.string()),
    landingPageEnabled: v.boolean(),
    landingPageTitle: v.optional(v.string()),
    landingPageSubtitle: v.optional(v.string()),
    landingPageContent: v.optional(v.string()),
    embedEnabled: v.boolean(),
    embedAllowedDomains: v.array(v.string()),
    trackingEnabled: v.boolean(),
    facebookPixelId: v.optional(v.string()),
    googleAnalyticsId: v.optional(v.string()),
    googleTagManagerId: v.optional(v.string()),
    customTrackingCode: v.optional(v.string()),
    viewCount: v.number(),
    submissionCount: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_active", ["organizationId", "isActive"])
    .index("by_slug", ["slug"]),

  formFields: defineTable({
    formId: v.id("forms"),
    key: v.string(),
    label: v.string(),
    type: formFieldType,
    placeholder: v.optional(v.string()),
    helpText: v.optional(v.string()),
    defaultValue: v.optional(v.string()),
    options: v.optional(v.any()),
    isRequired: v.boolean(),
    minLength: v.optional(v.number()),
    maxLength: v.optional(v.number()),
    minValue: v.optional(v.number()),
    maxValue: v.optional(v.number()),
    pattern: v.optional(v.string()),
    order: v.number(),
    width: v.number(),
    isHidden: v.boolean(),
    conditions: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_form", ["formId"])
    .index("by_form_order", ["formId", "order"]),

  formSubmissions: defineTable({
    formId: v.id("forms"),
    leadId: v.optional(v.id("leads")),
    data: v.any(),
    utmSource: v.optional(v.string()),
    utmMedium: v.optional(v.string()),
    utmCampaign: v.optional(v.string()),
    utmContent: v.optional(v.string()),
    utmTerm: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    referrer: v.optional(v.string()),
    deviceType: v.optional(v.string()),
    timeToComplete: v.optional(v.number()),
    submittedAt: v.number(),
  })
    .index("by_form", ["formId"])
    .index("by_form_submitted", ["formId", "submittedAt"]),

  // ============================================
  // EMAIL NURTURING
  // ============================================

  emailTemplates: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    subject: v.string(),
    body: v.string(),
    category: v.optional(v.string()),
    isSystem: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_organization", ["organizationId"]),

  emailSequences: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    isActive: v.boolean(),
    trigger: sequenceTrigger,
    triggerConfig: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_active", ["organizationId", "isActive"]),

  sequenceSteps: defineTable({
    sequenceId: v.id("emailSequences"),
    templateId: v.id("emailTemplates"),
    order: v.number(),
    delayMinutes: v.number(),
    createdAt: v.number(),
  })
    .index("by_sequence", ["sequenceId"])
    .index("by_sequence_order", ["sequenceId", "order"]),

  sequenceEnrollments: defineTable({
    sequenceId: v.id("emailSequences"),
    leadId: v.id("leads"),
    status: sequenceStatus,
    currentStep: v.number(),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
    pausedAt: v.optional(v.number()),
  })
    .index("by_sequence", ["sequenceId"])
    .index("by_lead", ["leadId"])
    .index("by_lead_status", ["leadId", "status"]),

  stepExecutions: defineTable({
    enrollmentId: v.id("sequenceEnrollments"),
    stepId: v.id("sequenceSteps"),
    status: stepStatus,
    scheduledAt: v.number(),
    sentAt: v.optional(v.number()),
    error: v.optional(v.string()),
  })
    .index("by_enrollment", ["enrollmentId"])
    .index("by_scheduled", ["scheduledAt", "status"]),

  // Transactional source outbox for Operating Layer. Domain mutations insert
  // a redacted envelope here in the same transaction; an action signs and
  // delivers it after commit so network failures never roll back CRM writes.
  operatingLayerOutbox: defineTable({
    eventId: v.string(),
    organizationId: v.id("organizations"),
    eventType: v.union(
      v.literal("deal.upserted"),
      v.literal("deal.deleted"),
      v.literal("pipeline.stage.updated"),
      v.literal("lead.upserted"),
      v.literal("lead.converted"),
      v.literal("account.updated"),
    ),
    objectType: v.union(
      v.literal("deals"),
      v.literal("dealStages"),
      v.literal("leads"),
      v.literal("accounts"),
    ),
    objectId: v.string(),
    objectUpdatedAt: v.number(),
    sourceRevision: v.string(),
    payload: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("delivering"),
      v.literal("delivered"),
      v.literal("failed"),
      v.literal("dead"),
    ),
    attempts: v.number(),
    nextAttemptAt: v.number(),
    lastError: v.optional(v.string()),
    responseStatus: v.optional(v.number()),
    deliveredAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_eventId", ["eventId"])
    .index("by_status_nextAttempt", ["status", "nextAttemptAt"])
    .index("by_organization_created", ["organizationId", "createdAt"]),

  // ============================================
  // BILLING & SUBSCRIPTIONS
  // ============================================

  subscriptions: defineTable({
    organizationId: v.id("organizations"),
    
    creemCustomerId: v.string(),
    creemSubscriptionId: v.optional(v.string()),
    creemProductId: v.optional(v.string()),
    
    status: subscriptionStatus,
    plan: planTier,
    
    seatsIncluded: v.number(),
    seatsUsed: v.number(),
    
    trialEndsAt: v.optional(v.number()),
    isTrialing: v.boolean(),
    
    currentPeriodStart: v.optional(v.number()),
    currentPeriodEnd: v.optional(v.number()),
    cancelAtPeriodEnd: v.boolean(),
    canceledAt: v.optional(v.number()),
    
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_creem_customer", ["creemCustomerId"])
    .index("by_creem_subscription", ["creemSubscriptionId"])
    .index("by_status", ["status"])
    .index("by_trial_ends", ["trialEndsAt"]),

  planLimits: defineTable({
    plan: planTier,
    
    maxSeats: v.number(),
    maxContacts: v.number(),
    maxDeals: v.number(),
    maxPipelines: v.number(),
    maxLeadLists: v.number(),
    maxForms: v.number(),
    maxEmailSequences: v.number(),
    maxStorageMb: v.number(),
    auditLogRetentionDays: v.number(),
    
    hasApiAccess: v.boolean(),
    hasCustomFields: v.boolean(),
    hasPlaybooks: v.boolean(),
    hasEmailSequences: v.boolean(),
    hasApprovals: v.boolean(),
    hasIntegrations: v.boolean(),
    hasAuditLogs: v.boolean(),
    hasSso: v.boolean(),
    hasWhiteLabel: v.boolean(),
    
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_plan", ["plan"]),

  featureOverrides: defineTable({
    organizationId: v.id("organizations"),
    feature: v.string(),
    value: v.any(),
    reason: v.optional(v.string()),
    grantedById: v.optional(v.id("users")),
    expiresAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_feature", ["organizationId", "feature"]),

  billingEvents: defineTable({
    organizationId: v.optional(v.id("organizations")),
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
    processedAt: v.optional(v.number()),
    error: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_creem_event", ["creemEventId"])
    .index("by_organization", ["organizationId"])
    .index("by_type", ["eventType"]),
});
