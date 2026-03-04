import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { dealStatus, temperature, priority } from "../schema";
import {
  requireAuth,
  requirePermission,
  canAccessResource,
  getTeamMemberIds,
  type PermissionScope,
} from "../lib/auth";
import { checkResourceLimit, checkOrgNotLocked } from "../billing/helpers";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    stageId: v.id("dealStages"),
    value: v.number(),
    currency: v.optional(v.string()),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    expectedCloseDate: v.optional(v.number()),
    temperature: v.optional(temperature),
    priority: v.optional(priority),
    description: v.optional(v.string()),
    notes: v.optional(v.string()),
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

    await checkOrgNotLocked(ctx, user.organizationId);
    await checkResourceLimit(ctx, user.organizationId, "deals");

    const stage = await ctx.db.get(args.stageId);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid stage");
    }

    const { sessionId, ...dealData } = args;
    const now = Date.now();

    const dealId = await ctx.db.insert("deals", {
      ...dealData,
      currency: dealData.currency || "USD",
      temperature: dealData.temperature || "WARM",
      priority: dealData.priority || "MEDIUM",
      status: "OPEN",
      probability: stage.probability,
      weightedValue: dealData.value * (stage.probability / 100),
      organizationId: user.organizationId,
      ownerId: user._id,
      createdBy: user._id,
      updatedBy: user._id,
      createdAt: now,
      updatedAt: now,
      lastActivityAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: "DEAL_CREATED",
      dealId,
      subject: `Created deal: ${dealData.name}`,
      description: `Deal created with value ${dealData.value}`,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return dealId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("deals"),
    name: v.optional(v.string()),
    stageId: v.optional(v.id("dealStages")),
    value: v.optional(v.number()),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    expectedCloseDate: v.optional(v.number()),
    temperature: v.optional(temperature),
    priority: v.optional(priority),
    description: v.optional(v.string()),
    notes: v.optional(v.string()),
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

    const deal = await ctx.db.get(args.id);
    if (!deal || deal.deletedAt || deal.organizationId !== user.organizationId) {
      throw new ConvexError("Deal not found");
    }

    if (user.role === "REP" && deal.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const { sessionId, id, stageId, value, ...updateData } = args;
    const now = Date.now();
    let newProbability = deal.probability;
    let newWeightedValue = deal.weightedValue;

    if (stageId && stageId !== deal.stageId) {
      const newStage = await ctx.db.get(stageId);
      if (!newStage || newStage.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid stage");
      }

      const oldStage = await ctx.db.get(deal.stageId);
      newProbability = newStage.probability;
      newWeightedValue = (value ?? deal.value) * (newProbability / 100);

      await ctx.db.insert("activities", {
        organizationId: user.organizationId,
        userId: user._id,
        type: "STAGE_CHANGE",
        dealId: id,
        subject: `Stage changed: ${oldStage?.name || "Unknown"} → ${newStage.name}`,
        occurredAt: now,
        createdAt: now,
        updatedAt: now,
      });
    }

    if (value !== undefined && value !== deal.value) {
      newWeightedValue = value * (newProbability / 100);

      await ctx.db.insert("activities", {
        organizationId: user.organizationId,
        userId: user._id,
        type: "VALUE_CHANGE",
        dealId: id,
        subject: `Value changed: ${deal.value} → ${value}`,
        occurredAt: now,
        createdAt: now,
        updatedAt: now,
      });
    }

    await ctx.db.patch(id, {
      ...updateData,
      ...(stageId && { stageId }),
      ...(value !== undefined && { value }),
      probability: newProbability,
      weightedValue: newWeightedValue,
      updatedBy: user._id,
      updatedAt: now,
      lastActivityAt: now,
    });

    return id;
  },
});

export const close = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("deals"),
    status: v.union(v.literal("WON"), v.literal("LOST")),
    reasonId: v.optional(v.id("dealReasons")),
    notes: v.optional(v.string()),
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

    const deal = await ctx.db.get(args.id);
    if (!deal || deal.deletedAt || deal.organizationId !== user.organizationId) {
      throw new ConvexError("Deal not found");
    }

    if (deal.status !== "OPEN") {
      throw new ConvexError("Deal is already closed");
    }

    if (user.role === "REP" && deal.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const now = Date.now();

    await ctx.db.patch(args.id, {
      status: args.status,
      closedAt: now,
      actualCloseDate: now,
      reasonId: args.reasonId,
      ...(args.notes && { notes: args.notes }),
      probability: args.status === "WON" ? 100 : 0,
      weightedValue: args.status === "WON" ? deal.value : 0,
      updatedBy: user._id,
      updatedAt: now,
      lastActivityAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: args.status === "WON" ? "DEAL_WON" : "DEAL_LOST",
      dealId: args.id,
      subject: `Deal ${args.status.toLowerCase()}: ${deal.name}`,
      description: args.notes,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { success: true };
  },
});

export const reopen = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("deals"),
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

    const deal = await ctx.db.get(args.id);
    if (!deal || deal.deletedAt || deal.organizationId !== user.organizationId) {
      throw new ConvexError("Deal not found");
    }

    if (deal.status === "OPEN") {
      throw new ConvexError("Deal is already open");
    }

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can reopen deals");
    }

    const stage = await ctx.db.get(deal.stageId);
    const now = Date.now();

    await ctx.db.patch(args.id, {
      status: "OPEN",
      closedAt: undefined,
      actualCloseDate: undefined,
      reasonId: undefined,
      probability: stage?.probability || 0,
      weightedValue: deal.value * ((stage?.probability || 0) / 100),
      updatedBy: user._id,
      updatedAt: now,
      lastActivityAt: now,
    });

    await ctx.db.insert("activities", {
      organizationId: user.organizationId,
      userId: user._id,
      type: "DEAL_REOPENED",
      dealId: args.id,
      subject: `Deal reopened: ${deal.name}`,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { success: true };
  },
});

export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("deals"),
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

    const deal = await ctx.db.get(args.id);
    if (!deal || deal.deletedAt || deal.organizationId !== user.organizationId) {
      throw new ConvexError("Deal not found");
    }

    if (user.role === "REP" && deal.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      updatedBy: user._id,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// ============================================
// BULK OPERATIONS
// ============================================

export const bulkDelete = mutation({
  args: {
    sessionId: v.id("sessions"),
    ids: v.array(v.id("deals")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx, args.sessionId);
    
    await requirePermission(ctx, user, "bulk.delete");
    const deleteScope = await requirePermission(ctx, user, "deals.delete");

    let teamMemberIds: string[] = [];
    if (deleteScope === "team" && user.teamId) {
      teamMemberIds = (await getTeamMemberIds(ctx, user.organizationId, user.teamId)) as string[];
    }

    const now = Date.now();
    let deletedCount = 0;
    const errors: { id: string; error: string }[] = [];

    for (const id of args.ids) {
      const deal = await ctx.db.get(id);
      
      if (!deal || deal.deletedAt) {
        errors.push({ id: id as string, error: "Deal not found or already deleted" });
        continue;
      }

      if (deal.organizationId !== user.organizationId) {
        errors.push({ id: id as string, error: "Deal belongs to different organization" });
        continue;
      }

      const canAccess = await canAccessResource(ctx, user, deal.ownerId, deleteScope);
      if (!canAccess) {
        errors.push({ id: id as string, error: "Permission denied for this deal" });
        continue;
      }

      await ctx.db.patch(id, {
        deletedAt: now,
        updatedBy: user._id,
        updatedAt: now,
      });
      deletedCount++;
    }

    return { 
      success: true, 
      deletedCount, 
      totalRequested: args.ids.length,
      errors: errors.length > 0 ? errors : undefined 
    };
  },
});

export const bulkMoveStage = mutation({
  args: {
    sessionId: v.id("sessions"),
    ids: v.array(v.id("deals")),
    stageId: v.id("dealStages"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx, args.sessionId);
    
    const updateScope = await requirePermission(ctx, user, "deals.update");

    const newStage = await ctx.db.get(args.stageId);
    if (!newStage || newStage.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid stage");
    }

    const now = Date.now();
    let movedCount = 0;
    const errors: { id: string; error: string }[] = [];

    for (const id of args.ids) {
      const deal = await ctx.db.get(id);
      
      if (!deal || deal.deletedAt) {
        errors.push({ id: id as string, error: "Deal not found or deleted" });
        continue;
      }

      if (deal.organizationId !== user.organizationId) {
        errors.push({ id: id as string, error: "Deal belongs to different organization" });
        continue;
      }

      const canAccess = await canAccessResource(ctx, user, deal.ownerId, updateScope);
      if (!canAccess) {
        errors.push({ id: id as string, error: "Permission denied for this deal" });
        continue;
      }

      if (deal.status !== "OPEN") {
        errors.push({ id: id as string, error: "Cannot move closed deal" });
        continue;
      }

      if (deal.stageId === args.stageId) {
        continue;
      }

      const oldStage = await ctx.db.get(deal.stageId);
      const newProbability = newStage.probability;
      const newWeightedValue = deal.value * (newProbability / 100);

      await ctx.db.patch(id, {
        stageId: args.stageId,
        probability: newProbability,
        weightedValue: newWeightedValue,
        updatedBy: user._id,
        updatedAt: now,
        lastActivityAt: now,
      });

      await ctx.db.insert("activities", {
        organizationId: user.organizationId,
        userId: user._id,
        type: "STAGE_CHANGE",
        dealId: id,
        subject: `Stage changed: ${oldStage?.name || "Unknown"} → ${newStage.name}`,
        description: "Bulk stage change",
        occurredAt: now,
        createdAt: now,
        updatedAt: now,
      });

      movedCount++;
    }

    return { 
      success: true, 
      movedCount, 
      totalRequested: args.ids.length,
      newStage: { id: newStage._id, name: newStage.name },
      errors: errors.length > 0 ? errors : undefined 
    };
  },
});

export const bulkUpdateOwner = mutation({
  args: {
    sessionId: v.id("sessions"),
    ids: v.array(v.id("deals")),
    ownerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx, args.sessionId);
    
    await requirePermission(ctx, user, "bulk.reassign");
    const updateScope = await requirePermission(ctx, user, "deals.update");

    const newOwner = await ctx.db.get(args.ownerId);
    if (!newOwner || newOwner.deletedAt || newOwner.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid owner");
    }

    const now = Date.now();
    let updatedCount = 0;
    const errors: { id: string; error: string }[] = [];

    for (const id of args.ids) {
      const deal = await ctx.db.get(id);
      
      if (!deal || deal.deletedAt) {
        errors.push({ id: id as string, error: "Deal not found or deleted" });
        continue;
      }

      if (deal.organizationId !== user.organizationId) {
        errors.push({ id: id as string, error: "Deal belongs to different organization" });
        continue;
      }

      const canAccess = await canAccessResource(ctx, user, deal.ownerId, updateScope);
      if (!canAccess) {
        errors.push({ id: id as string, error: "Permission denied for this deal" });
        continue;
      }

      if (deal.ownerId === args.ownerId) {
        continue;
      }

      const previousOwner = await ctx.db.get(deal.ownerId);

      await ctx.db.patch(id, {
        ownerId: args.ownerId,
        updatedBy: user._id,
        updatedAt: now,
      });

      await ctx.db.insert("activities", {
        organizationId: user.organizationId,
        userId: user._id,
        type: "STATUS_CHANGE",
        dealId: id,
        subject: `Owner changed: ${previousOwner?.name || "Unknown"} → ${newOwner.name}`,
        description: "Bulk owner reassignment",
        occurredAt: now,
        createdAt: now,
        updatedAt: now,
      });

      updatedCount++;
    }

    return { 
      success: true, 
      updatedCount, 
      totalRequested: args.ids.length,
      newOwner: { id: newOwner._id, name: newOwner.name },
      errors: errors.length > 0 ? errors : undefined 
    };
  },
});
