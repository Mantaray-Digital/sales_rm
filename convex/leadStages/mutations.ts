import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    color: v.string(),
    isConvertible: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can create lead stages");
    }

    const existingStages = await ctx.db
      .query("leadStages")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const maxOrder = existingStages.reduce((max, s) => Math.max(max, s.order), -1);
    const now = Date.now();

    const stageId = await ctx.db.insert("leadStages", {
      organizationId: user.organizationId,
      name: args.name,
      description: args.description,
      color: args.color,
      order: maxOrder + 1,
      isDefault: false,
      isConvertible: args.isConvertible ?? false,
      createdAt: now,
      updatedAt: now,
    });

    return stageId;
  },
});

export const update = mutation({
  args: {
    id: v.id("leadStages"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    isConvertible: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can update lead stages");
    }

    const stage = await ctx.db.get(args.id);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Lead stage not found");
    }

    const { id, ...updateData } = args;

    await ctx.db.patch(id, {
      ...updateData,
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const remove = mutation({
  args: {
    id: v.id("leadStages"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can delete lead stages");
    }

    const stage = await ctx.db.get(args.id);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Lead stage not found");
    }

    if (stage.isDefault) {
      throw new ConvexError("Cannot delete default lead stage");
    }

    const leadsInStage = await ctx.db
      .query("leads")
      .withIndex("by_organization_stage", (q) =>
        q.eq("organizationId", user.organizationId).eq("stageId", args.id)
      )
      .first();

    if (leadsInStage) {
      throw new ConvexError("Cannot delete stage with existing leads");
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});

export const reorder = mutation({
  args: {
    stageIds: v.array(v.id("leadStages")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can reorder lead stages");
    }

    const now = Date.now();

    for (let i = 0; i < args.stageIds.length; i++) {
      const stage = await ctx.db.get(args.stageIds[i]);
      if (!stage || stage.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid stage");
      }

      await ctx.db.patch(args.stageIds[i], {
        order: i,
        updatedAt: now,
      });
    }

    return { success: true };
  },
});
