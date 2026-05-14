import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth, requirePermission } from "../lib/auth";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    // Anyone who can read deals can see the pipelines they're organized into.
    await requirePermission(ctx, user, "deals.read");

    const pipelines = await ctx.db
      .query("pipelines")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    pipelines.sort((a, b) => a.order - b.order);
    return pipelines;
  },
});

export const getById = query({
  args: { id: v.id("pipelines") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await requirePermission(ctx, user, "deals.read");

    const pipeline = await ctx.db.get(args.id);
    if (
      !pipeline ||
      pipeline.deletedAt ||
      pipeline.organizationId !== user.organizationId
    ) {
      throw new ConvexError("Pipeline not found");
    }
    return pipeline;
  },
});
