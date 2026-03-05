import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const list = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const stages = await ctx.db
      .query("leadStages")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const leads = await ctx.db
      .query("leads")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    stages.sort((a, b) => a.order - b.order);

    const data = stages.map((stage) => {
      const stageLeads = leads.filter((l) => l.stageId === stage._id);
      return {
        ...stage,
        _count: { leads: stageLeads.length },
      };
    });

    return data;
  },
});

export const getById = query({
  args: {
    id: v.id("leadStages"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const stage = await ctx.db.get(args.id);
    if (!stage || stage.organizationId !== user.organizationId) {
      throw new ConvexError("Lead stage not found");
    }

    const leads = await ctx.db
      .query("leads")
      .withIndex("by_organization_stage", (q) =>
        q.eq("organizationId", user.organizationId).eq("stageId", args.id)
      )
      .collect();

    const activeLeads = leads.filter((l) => !l.deletedAt);

    return {
      ...stage,
      _count: { leads: activeLeads.length },
    };
  },
});
