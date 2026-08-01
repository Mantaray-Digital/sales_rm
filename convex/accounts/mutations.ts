import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";
import { queueOperatingLayerAccount } from "../integrations/operatingLayer";

export const create = mutation({
  args: {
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
    const user = await requireAuth(ctx);

    const { tagIds, ...accountData } = args;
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

    await queueOperatingLayerAccount(ctx, accountId);

    return accountId;
  },
});

export const update = mutation({
  args: {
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
    const user = await requireAuth(ctx);

    const account = await ctx.db.get(args.id);
    if (!account || account.deletedAt || account.organizationId !== user.organizationId) {
      throw new ConvexError("Account not found");
    }

    if (user.role === "REP" && account.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const { id, tagIds, healthScore, ...updateData } = args;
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

    await queueOperatingLayerAccount(ctx, id);

    return id;
  },
});

export const remove = mutation({
  args: {
    id: v.id("accounts"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const account = await ctx.db.get(args.id);
    if (!account || account.deletedAt || account.organizationId !== user.organizationId) {
      throw new ConvexError("Account not found");
    }

    if (user.role === "REP" && account.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const now = Date.now();
    await ctx.db.patch(args.id, {
      deletedAt: now,
      updatedBy: user._id,
      updatedAt: now,
    });
    await queueOperatingLayerAccount(ctx, args.id);

    return { success: true };
  },
});

export const bulkDelete = mutation({
  args: {
    ids: v.array(v.id("accounts")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can perform bulk delete");
    }

    const now = Date.now();
    let deleted = 0;

    for (const id of args.ids) {
      const account = await ctx.db.get(id);
      if (account && !account.deletedAt && account.organizationId === user.organizationId) {
        await ctx.db.patch(id, { deletedAt: now, updatedBy: user._id, updatedAt: now });
        await queueOperatingLayerAccount(ctx, id);
        deleted++;
      }
    }

    return { deleted };
  },
});

export const bulkUpdateOwner = mutation({
  args: {
    ids: v.array(v.id("accounts")),
    ownerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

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
        await queueOperatingLayerAccount(ctx, id);
        updated++;
      }
    }

    return { updated };
  },
});
