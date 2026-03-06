import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const list = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const tags = await ctx.db
      .query("tags")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    tags.sort((a, b) => a.name.localeCompare(b.name));

    return tags;
  },
});

export const getById = query({
  args: {
    id: v.id("tags"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const tag = await ctx.db.get(args.id);
    if (!tag || tag.organizationId !== user.organizationId) {
      throw new ConvexError("Tag not found");
    }

    return tag;
  },
});
