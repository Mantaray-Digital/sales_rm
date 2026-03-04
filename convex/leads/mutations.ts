import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { leadStatus, temperature, priority, lostReason, activityType, callOutcome, outcome } from "../schema";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    website: v.optional(v.string()),
    stageId: v.id("leadStages"),
    ownerId: v.optional(v.id("users")),
    leadSourceId: v.optional(v.id("leadSources")),
    score: v.optional(v.number()),
    temperature: v.optional(temperature),
    priority: v.optional(priority),
    notes: v.optional(v.string()),
    customFields: v.optional(v.any()),
    tagIds: v.optional(v.array(v.id("tags"))),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const stage = await ctx.db.get(args.stageId);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid stage");
    }

    const { sessionId, tagIds, ...leadData } = args;
    const now = Date.now();

    const leadId = await ctx.db.insert("leads", {
      ...leadData,
      ownerId: leadData.ownerId ?? user._id,
      score: leadData.score ?? 0,
      temperature: leadData.temperature ?? "WARM",
      priority: leadData.priority ?? "MEDIUM",
      status: "ACTIVE",
      organizationId: user.organizationId,
      createdAt: now,
      updatedAt: now,
    });

    if (tagIds?.length) {
      for (const tagId of tagIds) {
        await ctx.db.insert("leadTags", {
          leadId,
          tagId,
        });
      }
    }

    return leadId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    website: v.optional(v.string()),
    stageId: v.optional(v.id("leadStages")),
    ownerId: v.optional(v.id("users")),
    leadSourceId: v.optional(v.id("leadSources")),
    score: v.optional(v.number()),
    temperature: v.optional(temperature),
    priority: v.optional(priority),
    notes: v.optional(v.string()),
    customFields: v.optional(v.any()),
    tagIds: v.optional(v.array(v.id("tags"))),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const { sessionId, id, tagIds, stageId, ...updateData } = args;
    const now = Date.now();

    if (stageId && stageId !== lead.stageId) {
      const newStage = await ctx.db.get(stageId);
      if (!newStage || newStage.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid stage");
      }

      const oldStage = await ctx.db.get(lead.stageId);
      await ctx.db.insert("activities", {
        organizationId: user.organizationId,
        userId: user._id,
        type: "STAGE_CHANGE",
        leadId: id,
        subject: `Stage changed: ${oldStage?.name || "Unknown"} → ${newStage.name}`,
        occurredAt: now,
        createdAt: now,
        updatedAt: now,
      });
    }

    await ctx.db.patch(id, {
      ...updateData,
      ...(stageId && { stageId }),
      updatedAt: now,
    });

    if (tagIds !== undefined) {
      const existingTags = await ctx.db
        .query("leadTags")
        .withIndex("by_lead", (q) => q.eq("leadId", id))
        .collect();

      for (const tag of existingTags) {
        await ctx.db.delete(tag._id);
      }

      for (const tagId of tagIds) {
        await ctx.db.insert("leadTags", {
          leadId: id,
          tagId,
        });
      }
    }

    return id;
  },
});

export const moveStage = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
    stageId: v.id("leadStages"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const newStage = await ctx.db.get(args.stageId);
    if (!newStage || newStage.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid stage");
    }

    const oldStage = await ctx.db.get(lead.stageId);
    const now = Date.now();

    await ctx.db.patch(args.id, {
      stageId: args.stageId,
      updatedAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: "STAGE_CHANGE",
      leadId: args.id,
      subject: `Moved to ${newStage.name}`,
      description: `Lead moved from ${oldStage?.name || "Unknown"} to ${newStage.name}`,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { success: true };
  },
});

export const updateScore = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
    score: v.number(),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    if (args.score < 0 || args.score > 100) {
      throw new ConvexError("Score must be between 0 and 100");
    }

    await ctx.db.patch(args.id, {
      score: args.score,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const updateOwner = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
    ownerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const newOwner = await ctx.db.get(args.ownerId);
    if (!newOwner || newOwner.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid owner");
    }

    await ctx.db.patch(args.id, {
      ownerId: args.ownerId,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const convertToContact = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
    accountId: v.optional(v.id("accounts")),
    createNewAccount: v.optional(v.boolean()),
    accountName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    if (lead.convertedToContactId) {
      throw new ConvexError("Lead already has a linked contact");
    }

    const now = Date.now();
    let accountId = args.accountId;

    if (args.createNewAccount && args.accountName) {
      accountId = await ctx.db.insert("accounts", {
        name: args.accountName,
        organizationId: user.organizationId,
        ownerId: lead.ownerId ?? user._id,
        createdBy: user._id,
        updatedBy: user._id,
        createdAt: now,
        updatedAt: now,
      });
    }

    const contactName = [lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unknown";

    const contactId = await ctx.db.insert("contacts", {
      name: contactName,
      email: lead.email,
      phone: lead.phone,
      title: lead.jobTitle,
      organizationId: user.organizationId,
      ownerId: lead.ownerId ?? user._id,
      accountId,
      status: "PROSPECT",
      isPrimary: !accountId,
      createdBy: user._id,
      updatedBy: user._id,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(args.id, {
      convertedToContactId: contactId,
      updatedAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: "LEAD_CONVERTED_TO_CONTACT",
      leadId: args.id,
      contactId,
      subject: "Contact created from lead",
      description: `Contact created: ${contactName}. Lead remains in pipeline.`,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { leadId: args.id, contactId, accountId };
  },
});

export const convertToDeal = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
    accountId: v.optional(v.id("accounts")),
    createNewAccount: v.optional(v.boolean()),
    accountName: v.optional(v.string()),
    dealName: v.string(),
    dealValue: v.optional(v.number()),
    dealStageId: v.id("dealStages"),
    expectedCloseDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    if (lead.status === "CONVERTED") {
      throw new ConvexError("Lead already converted");
    }

    const dealStage = await ctx.db.get(args.dealStageId);
    if (!dealStage || dealStage.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid deal stage");
    }

    const now = Date.now();
    let accountId = args.accountId;

    if (args.createNewAccount && args.accountName) {
      accountId = await ctx.db.insert("accounts", {
        name: args.accountName,
        organizationId: user.organizationId,
        ownerId: lead.ownerId ?? user._id,
        createdBy: user._id,
        updatedBy: user._id,
        createdAt: now,
        updatedAt: now,
      });
    }

    if (!accountId) {
      throw new ConvexError("Account is required to create a deal");
    }

    const contactName = [lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unknown";

    const contactId = await ctx.db.insert("contacts", {
      name: contactName,
      email: lead.email,
      phone: lead.phone,
      title: lead.jobTitle,
      organizationId: user.organizationId,
      ownerId: lead.ownerId ?? user._id,
      accountId,
      status: "PROSPECT",
      isPrimary: true,
      createdBy: user._id,
      updatedBy: user._id,
      createdAt: now,
      updatedAt: now,
    });

    const dealValue = args.dealValue ?? 0;
    const dealId = await ctx.db.insert("deals", {
      name: args.dealName,
      value: dealValue,
      currency: "USD",
      stageId: args.dealStageId,
      contactId,
      accountId,
      organizationId: user.organizationId,
      ownerId: lead.ownerId ?? user._id,
      probability: dealStage.probability,
      weightedValue: dealValue * (dealStage.probability / 100),
      expectedCloseDate: args.expectedCloseDate ?? now + 30 * 24 * 60 * 60 * 1000,
      status: "OPEN",
      temperature: lead.temperature,
      priority: lead.priority,
      createdBy: user._id,
      updatedBy: user._id,
      createdAt: now,
      updatedAt: now,
      lastActivityAt: now,
    });

    await ctx.db.patch(args.id, {
      status: "CONVERTED",
      convertedAt: now,
      convertedToContactId: contactId,
      convertedToDealId: dealId,
      updatedAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: "DEAL_CREATED",
      leadId: args.id,
      contactId,
      dealId,
      subject: "Lead converted to deal",
      description: `Lead converted to deal: ${args.dealName}`,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { leadId: args.id, contactId, dealId, accountId };
  },
});

export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const bulkMoveStage = mutation({
  args: {
    sessionId: v.id("sessions"),
    leadIds: v.array(v.id("leads")),
    stageId: v.id("leadStages"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    if (user.role === "REP") {
      throw new ConvexError("Permission denied");
    }

    const stage = await ctx.db.get(args.stageId);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid stage");
    }

    const now = Date.now();
    let updated = 0;

    for (const leadId of args.leadIds) {
      const lead = await ctx.db.get(leadId);
      if (lead && !lead.deletedAt && lead.organizationId === user.organizationId) {
        await ctx.db.patch(leadId, {
          stageId: args.stageId,
          updatedAt: now,
        });
        updated++;
      }
    }

    return { updated, message: `${updated} leads moved to ${stage.name}` };
  },
});

export const bulkUpdateOwner = mutation({
  args: {
    sessionId: v.id("sessions"),
    leadIds: v.array(v.id("leads")),
    ownerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    if (user.role === "REP") {
      throw new ConvexError("Permission denied");
    }

    const newOwner = await ctx.db.get(args.ownerId);
    if (!newOwner || newOwner.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid owner");
    }

    const now = Date.now();
    let updated = 0;

    for (const leadId of args.leadIds) {
      const lead = await ctx.db.get(leadId);
      if (lead && !lead.deletedAt && lead.organizationId === user.organizationId) {
        await ctx.db.patch(leadId, {
          ownerId: args.ownerId,
          updatedAt: now,
        });
        updated++;
      }
    }

    return { updated, message: `${updated} leads assigned to ${newOwner.name}` };
  },
});

export const bulkDelete = mutation({
  args: {
    sessionId: v.id("sessions"),
    leadIds: v.array(v.id("leads")),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    if (user.role === "REP") {
      throw new ConvexError("Permission denied");
    }

    const now = Date.now();
    let deleted = 0;

    for (const leadId of args.leadIds) {
      const lead = await ctx.db.get(leadId);
      if (lead && !lead.deletedAt && lead.organizationId === user.organizationId) {
        await ctx.db.patch(leadId, {
          deletedAt: now,
          updatedAt: now,
        });
        deleted++;
      }
    }

    return { deleted, message: `${deleted} leads deleted` };
  },
});

export const markAsLost = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
    reason: lostReason,
    reasonOther: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const now = Date.now();

    await ctx.db.patch(args.id, {
      status: "LOST",
      lostReason: args.reason,
      lostReasonOther: args.reasonOther,
      lostAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: "LEAD_LOST",
      leadId: args.id,
      subject: `Lead marked as lost`,
      description: args.reason === "OTHER" ? args.reasonOther : args.reason.replace(/_/g, " ").toLowerCase(),
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { success: true };
  },
});

export const snoozeLead = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
    snoozeUntil: v.number(),
    reason: v.optional(v.string()),
    createTask: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const now = Date.now();
    const leadName = [lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Lead";

    await ctx.db.patch(args.id, {
      snoozeUntil: args.snoozeUntil,
      snoozeReason: args.reason,
      updatedAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: "LEAD_SNOOZED",
      leadId: args.id,
      subject: `Lead snoozed until ${new Date(args.snoozeUntil).toLocaleDateString()}`,
      description: args.reason,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    if (args.createTask !== false) {
      await ctx.db.insert("tasks", {
        organizationId: user.organizationId,
        assigneeId: lead.ownerId ?? user._id,
        createdById: user._id,
        leadId: args.id,
        title: `Follow up with ${leadName}`,
        description: args.reason ?? `Snoozed lead - follow up required`,
        dueDate: args.snoozeUntil,
        priority: "MEDIUM",
        status: "TODO",
        reminderSent: false,
        escalationLevel: 0,
        createdAt: now,
        updatedAt: now,
      });
    }

    return { success: true };
  },
});

export const logActivity = mutation({
  args: {
    sessionId: v.id("sessions"),
    leadId: v.id("leads"),
    type: activityType,
    subject: v.string(),
    description: v.optional(v.string()),
    callOutcome: v.optional(callOutcome),
    outcome: v.optional(outcome),
    duration: v.optional(v.number()),
    occurredAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.leadId);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const now = Date.now();

    const activityId = await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: args.type,
      leadId: args.leadId,
      subject: args.subject,
      description: args.description,
      callOutcome: args.callOutcome,
      outcome: args.outcome,
      duration: args.duration,
      occurredAt: args.occurredAt ?? now,
      createdAt: now,
      updatedAt: now,
    });

    return { activityId };
  },
});

export const createTask = mutation({
  args: {
    sessionId: v.id("sessions"),
    leadId: v.id("leads"),
    title: v.string(),
    description: v.optional(v.string()),
    dueDate: v.number(),
    priority: priority,
    assigneeId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const lead = await ctx.db.get(args.leadId);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const now = Date.now();

    const taskId = await ctx.db.insert("tasks", {
      organizationId: user.organizationId,
      assigneeId: args.assigneeId ?? lead.ownerId ?? user._id,
      createdById: user._id,
      leadId: args.leadId,
      title: args.title,
      description: args.description,
      dueDate: args.dueDate,
      priority: args.priority,
      status: "TODO",
      reminderSent: false,
      escalationLevel: 0,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: "TASK_CREATED",
      leadId: args.leadId,
      subject: `Task created: ${args.title}`,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { taskId };
  },
});

export const completeTask = mutation({
  args: {
    sessionId: v.id("sessions"),
    taskId: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const task = await ctx.db.get(args.taskId);
    if (!task || task.deletedAt || task.organizationId !== user.organizationId) {
      throw new ConvexError("Task not found");
    }

    const now = Date.now();

    await ctx.db.patch(args.taskId, {
      status: "COMPLETED",
      completedAt: now,
      updatedAt: now,
    });

    return { success: true };
  },
});
