import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const create = mutation({
  args: {
    name: v.string(),
    probability: v.optional(v.number()),
    color: v.optional(v.string()),
    order: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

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
    id: v.id("dealStages"),
    name: v.optional(v.string()),
    probability: v.optional(v.number()),
    color: v.optional(v.string()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can manage deal stages");
    }

    const stage = await ctx.db.get(args.id);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Stage not found");
    }

    const { id, isDefault, probability, ...updateData } = args;
    const probabilityChanged =
      probability !== undefined && probability !== stage.probability;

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

    const now = Date.now();

    await ctx.db.patch(id, {
      ...updateData,
      ...(probability !== undefined && { probability }),
      ...(isDefault !== undefined && { isDefault }),
      updatedAt: now,
    });

    // Source of truth for win-probability is the stage. When it moves, every
    // open deal on this stage must be recomputed or its cached probability
    // and weightedValue go stale until the deal is next touched.
    if (probabilityChanged) {
      const openDealsOnStage = await ctx.db
        .query("deals")
        .withIndex("by_organization_stage", (q) =>
          q.eq("organizationId", user.organizationId).eq("stageId", id)
        )
        .filter((q) =>
          q.and(
            q.eq(q.field("status"), "OPEN"),
            q.eq(q.field("deletedAt"), undefined)
          )
        )
        .collect();

      for (const deal of openDealsOnStage) {
        await ctx.db.patch(deal._id, {
          probability: probability!,
          weightedValue: deal.value * (probability! / 100),
          updatedAt: now,
        });
      }
    }

    return id;
  },
});

export const remove = mutation({
  args: {
    id: v.id("dealStages"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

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
    stages: v.array(v.object({ id: v.id("dealStages"), order: v.number() })),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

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
