import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
    phone: v.optional(v.string()),
    addressStreet: v.optional(v.string()),
    addressCity: v.optional(v.string()),
    addressState: v.optional(v.string()),
    addressZip: v.optional(v.string()),
    addressCountry: v.optional(v.string()),
    employeeCount: v.optional(v.number()),
    annualRevenue: v.optional(v.number()),
    notes: v.optional(v.string()),
    tagIds: v.optional(v.array(v.id("tags"))),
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

    const { sessionId, tagIds, ...accountData } = args;
    const now = Date.now();

    const accountId = await ctx.db.insert("accounts", {
      ...accountData,
      organizationId: user.organizationId,
      ownerId: user._id,
      createdBy: user._id,
      updatedBy: user._id,
      createdAt: now,
      updatedAt: now,
    });

    if (tagIds && tagIds.length > 0) {
      for (const tagId of tagIds) {
        await ctx.db.insert("accountTags", { accountId, tagId });
      }
    }

    return accountId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("accounts"),
    name: v.optional(v.string()),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
    phone: v.optional(v.string()),
    addressStreet: v.optional(v.string()),
    addressCity: v.optional(v.string()),
    addressState: v.optional(v.string()),
    addressZip: v.optional(v.string()),
    addressCountry: v.optional(v.string()),
    employeeCount: v.optional(v.number()),
    annualRevenue: v.optional(v.number()),
    healthScore: v.optional(v.number()),
    notes: v.optional(v.string()),
    tagIds: v.optional(v.array(v.id("tags"))),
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

    const account = await ctx.db.get(args.id);
    if (!account || account.deletedAt || account.organizationId !== user.organizationId) {
      throw new ConvexError("Account not found");
    }

    if (user.role === "REP" && account.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const { sessionId, id, tagIds, healthScore, ...updateData } = args;
    const now = Date.now();

    await ctx.db.patch(id, {
      ...updateData,
      ...(healthScore !== undefined && { healthScore, healthScoreUpdatedAt: now }),
      updatedBy: user._id,
      updatedAt: now,
    });

    if (tagIds !== undefined) {
      const existingTags = await ctx.db
        .query("accountTags")
        .withIndex("by_account", (q) => q.eq("accountId", id))
        .collect();
      for (const tag of existingTags) {
        await ctx.db.delete(tag._id);
      }
      for (const tagId of tagIds) {
        await ctx.db.insert("accountTags", { accountId: id, tagId });
      }
    }

    return id;
  },
});

export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("accounts"),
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

    const account = await ctx.db.get(args.id);
    if (!account || account.deletedAt || account.organizationId !== user.organizationId) {
      throw new ConvexError("Account not found");
    }

    if (user.role === "REP" && account.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      updatedBy: user._id,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const bulkDelete = mutation({
  args: {
    sessionId: v.id("sessions"),
    ids: v.array(v.id("accounts")),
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
      throw new ConvexError("Only admins can perform bulk delete");
    }

    const now = Date.now();
    let deleted = 0;

    for (const id of args.ids) {
      const account = await ctx.db.get(id);
      if (account && !account.deletedAt && account.organizationId === user.organizationId) {
        await ctx.db.patch(id, { deletedAt: now, updatedBy: user._id, updatedAt: now });
        deleted++;
      }
    }

    return { deleted };
  },
});

export const bulkUpdateOwner = mutation({
  args: {
    sessionId: v.id("sessions"),
    ids: v.array(v.id("accounts")),
    ownerId: v.id("users"),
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
      throw new ConvexError("Only admins can reassign accounts");
    }

    const newOwner = await ctx.db.get(args.ownerId);
    if (!newOwner || newOwner.deletedAt || newOwner.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid owner");
    }

    const now = Date.now();
    let updated = 0;

    for (const id of args.ids) {
      const account = await ctx.db.get(id);
      if (account && !account.deletedAt && account.organizationId === user.organizationId) {
        await ctx.db.patch(id, { ownerId: args.ownerId, updatedBy: user._id, updatedAt: now });
        updated++;
      }
    }

    return { updated };
  },
});
