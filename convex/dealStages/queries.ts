import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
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
