import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const list = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const stages = await ctx.db
      .query("dealStages")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    stages.sort((a, b) => a.order - b.order);

    const enrichedStages = await Promise.all(
      stages.map(async (stage) => {
        const dealCount = (await ctx.db
          .query("deals")
          .withIndex("by_organization_stage", (q) =>
            q.eq("organizationId", user.organizationId).eq("stageId", stage._id)
          )
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect()).length;

        return { ...stage, _count: { deals: dealCount } };
      })
    );

    return { data: enrichedStages };
  },
});

export const getById = query({
  args: {
    id: v.id("dealStages"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const stage = await ctx.db.get(args.id);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Stage not found");
    }

    const dealCount = (await ctx.db
      .query("deals")
      .withIndex("by_organization_stage", (q) =>
        q.eq("organizationId", user.organizationId).eq("stageId", stage._id)
      )
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .collect()).length;

    return { ...stage, _count: { deals: dealCount } };
  },
});
