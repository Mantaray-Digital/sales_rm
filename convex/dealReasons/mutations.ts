import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    type: v.union(v.literal("WON"), v.literal("LOST")),
    category: v.optional(v.string()),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can manage deal reasons");
    }

    const reasonId = await ctx.db.insert("dealReasons", {
      organizationId: user.organizationId,
      name: args.name,
      type: args.type,
      category: args.category,
      createdAt: Date.now(),
    });

    return reasonId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("dealReasons"),
    name: v.optional(v.string()),
    category: v.optional(v.string()),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can manage deal reasons");
    }

    const reason = await ctx.db.get(args.id);
    if (!reason || reason.organizationId !== user.organizationId) {
      throw new ConvexError("Deal reason not found");
    }

    const { sessionId, id, ...updateData } = args;

    const updates: Record<string, string | undefined> = {};
    if (updateData.name !== undefined) updates.name = updateData.name;
    if (updateData.category !== undefined) updates.category = updateData.category;

    if (Object.keys(updates).length > 0) {
      await ctx.db.patch(id, updates);
    }

    return id;
  },
});

export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("dealReasons"),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can manage deal reasons");
    }

    const reason = await ctx.db.get(args.id);
    if (!reason || reason.organizationId !== user.organizationId) {
      throw new ConvexError("Deal reason not found");
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});
