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
    sessionId: v.id("sessions"),
    id: v.id("tags"),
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

    const tag = await ctx.db.get(args.id);
    if (!tag || tag.organizationId !== user.organizationId) {
      throw new ConvexError("Tag not found");
    }

    return tag;
  },
});
