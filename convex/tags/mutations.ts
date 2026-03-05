import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    color: v.string(),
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

    const existing = await ctx.db
      .query("tags")
      .withIndex("by_organization_name", (q) =>
        q.eq("organizationId", user.organizationId).eq("name", args.name)
      )
      .first();

    if (existing) {
      throw new ConvexError("Tag with this name already exists");
    }

    const tagId = await ctx.db.insert("tags", {
      organizationId: user.organizationId,
      name: args.name,
      color: args.color,
      createdAt: Date.now(),
    });

    return tagId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("tags"),
    name: v.optional(v.string()),
    color: v.optional(v.string()),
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

    if (args.name && args.name !== tag.name) {
      const newName = args.name;
      const existing = await ctx.db
        .query("tags")
        .withIndex("by_organization_name", (q) =>
          q.eq("organizationId", user.organizationId).eq("name", newName)
        )
        .first();

      if (existing) {
        throw new ConvexError("Tag with this name already exists");
      }
    }

    const { sessionId, id, ...updateData } = args;

    await ctx.db.patch(id, updateData);

    return id;
  },
});

export const remove = mutation({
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

    const contactTags = await ctx.db
      .query("contactTags")
      .withIndex("by_tag", (q) => q.eq("tagId", args.id))
      .collect();

    for (const ct of contactTags) {
      await ctx.db.delete(ct._id);
    }

    const accountTags = await ctx.db
      .query("accountTags")
      .withIndex("by_tag", (q) => q.eq("tagId", args.id))
      .collect();

    for (const at of accountTags) {
      await ctx.db.delete(at._id);
    }

    const dealTags = await ctx.db
      .query("dealTags")
      .withIndex("by_tag", (q) => q.eq("tagId", args.id))
      .collect();

    for (const dt of dealTags) {
      await ctx.db.delete(dt._id);
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});
