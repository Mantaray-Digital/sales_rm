import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth, requirePermission } from "../lib/auth";
import { checkResourceLimit, checkOrgNotLocked } from "../billing/helpers";

export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    await checkOrgNotLocked(ctx, user.organizationId);
    // Reuse the existing "settings.organization" perm since pipeline
    // structure is an org-level admin concern. Custom roles can grant it
    // independently of the legacy ADMIN/MANAGER/REP enum.
    await requirePermission(ctx, user, "settings.organization");
    await checkResourceLimit(ctx, user.organizationId, "pipelines");

    const existing = await ctx.db
      .query("pipelines")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const maxOrder = existing.reduce((m, p) => Math.max(m, p.order), -1);
    const isFirst = existing.length === 0;
    const now = Date.now();

    const pipelineId = await ctx.db.insert("pipelines", {
      organizationId: user.organizationId,
      name: args.name,
      description: args.description,
      color: args.color,
      isDefault: isFirst,
      order: maxOrder + 1,
      createdAt: now,
      updatedAt: now,
    });

    return pipelineId;
  },
});

export const update = mutation({
  args: {
    id: v.id("pipelines"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await requirePermission(ctx, user, "settings.organization");

    const pipeline = await ctx.db.get(args.id);
    if (
      !pipeline ||
      pipeline.deletedAt ||
      pipeline.organizationId !== user.organizationId
    ) {
      throw new ConvexError("Pipeline not found");
    }

    const { id, isDefault, ...rest } = args;

    if (isDefault === true) {
      const others = await ctx.db
        .query("pipelines")
        .withIndex("by_organization_deleted", (q) =>
          q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
        )
        .collect();
      for (const p of others) {
        if (p._id !== id && p.isDefault) {
          await ctx.db.patch(p._id, { isDefault: false });
        }
      }
    }

    await ctx.db.patch(id, {
      ...rest,
      ...(isDefault !== undefined && { isDefault }),
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const remove = mutation({
  args: { id: v.id("pipelines") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await requirePermission(ctx, user, "settings.organization");

    const pipeline = await ctx.db.get(args.id);
    if (
      !pipeline ||
      pipeline.deletedAt ||
      pipeline.organizationId !== user.organizationId
    ) {
      throw new ConvexError("Pipeline not found");
    }

    if (pipeline.isDefault) {
      throw new ConvexError("Cannot delete the default pipeline");
    }

    const dealsInPipeline = await ctx.db
      .query("deals")
      .withIndex("by_organization_pipeline", (q) =>
        q.eq("organizationId", user.organizationId).eq("pipelineId", args.id)
      )
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .first();

    if (dealsInPipeline) {
      throw new ConvexError(
        "Cannot delete pipeline with existing deals. Move or close deals first."
      );
    }

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});
