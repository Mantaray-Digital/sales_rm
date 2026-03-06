import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const list = query({
  args: {
    type: v.optional(v.union(v.literal("WON"), v.literal("LOST"))),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    let reasons = await ctx.db
      .query("dealReasons")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", user.organizationId)
      )
      .collect();

    if (args.type) {
      reasons = reasons.filter((r) => r.type === args.type);
    }

    return reasons;
  },
});

export const wonReasons = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const allReasons = await ctx.db
      .query("dealReasons")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", user.organizationId)
      )
      .collect();

    return allReasons.filter((r) => r.type === "WON");
  },
});

export const lostReasons = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const allReasons = await ctx.db
      .query("dealReasons")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", user.organizationId)
      )
      .collect();

    return allReasons.filter((r) => r.type === "LOST");
  },
});

export const getById = query({
  args: {
    id: v.id("dealReasons"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const reason = await ctx.db.get(args.id);
    if (!reason || reason.organizationId !== user.organizationId) {
      throw new ConvexError("Deal reason not found");
    }

    return reason;
  },
});
