import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    probability: v.optional(v.number()),
    color: v.optional(v.string()),
    order: v.optional(v.number()),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can manage deal stages");
    }

    const existingStages = await ctx.db
      .query("dealStages")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const maxOrder = existingStages.reduce((max, s) => Math.max(max, s.order), -1);
    const now = Date.now();

    const stageId = await ctx.db.insert("dealStages", {
      organizationId: user.organizationId,
      name: args.name,
      probability: args.probability ?? 0,
      color: args.color ?? "#6366f1",
      order: args.order ?? maxOrder + 1,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    });

    return stageId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("dealStages"),
    name: v.optional(v.string()),
    probability: v.optional(v.number()),
    color: v.optional(v.string()),
    isDefault: v.optional(v.boolean()),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can manage deal stages");
    }

    const stage = await ctx.db.get(args.id);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Stage not found");
    }

    const { sessionId, id, isDefault, ...updateData } = args;

    if (isDefault === true) {
      const allStages = await ctx.db
        .query("dealStages")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .collect();
      for (const s of allStages) {
        if (s.isDefault) {
          await ctx.db.patch(s._id, { isDefault: false });
        }
      }
    }

    await ctx.db.patch(id, {
      ...updateData,
      ...(isDefault !== undefined && { isDefault }),
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("dealStages"),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can manage deal stages");
    }

    const stage = await ctx.db.get(args.id);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Stage not found");
    }

    const dealsInStage = await ctx.db
      .query("deals")
      .withIndex("by_organization_stage", (q) =>
        q.eq("organizationId", user.organizationId).eq("stageId", args.id)
      )
      .first();

    if (dealsInStage) {
      throw new ConvexError("Cannot delete stage with existing deals");
    }

    await ctx.db.delete(args.id);
    return { success: true };
  },
});

export const reorder = mutation({
  args: {
    sessionId: v.id("sessions"),
    stages: v.array(v.object({ id: v.id("dealStages"), order: v.number() })),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can manage deal stages");
    }

    for (const { id, order } of args.stages) {
      const stage = await ctx.db.get(id);
      if (stage && stage.organizationId === user.organizationId) {
        await ctx.db.patch(id, { order, updatedAt: Date.now() });
      }
    }

    return { success: true };
  },
});
