import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { activityType, outcome } from "../schema";
import { requireAuth } from "../lib/auth";

export const create = mutation({
  args: {
    type: activityType,
    subject: v.string(),
    description: v.optional(v.string()),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    leadId: v.optional(v.id("leads")),
    occurredAt: v.optional(v.number()),
    duration: v.optional(v.number()),
    outcome: v.optional(outcome),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (args.contactId) {
      const contact = await ctx.db.get(args.contactId);
      if (!contact || contact.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid contact");
      }
    }

    if (args.accountId) {
      const account = await ctx.db.get(args.accountId);
      if (!account || account.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid account");
      }
    }

    if (args.dealId) {
      const deal = await ctx.db.get(args.dealId);
      if (!deal || deal.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid deal");
      }
    }

    if (args.leadId) {
      const lead = await ctx.db.get(args.leadId);
      if (!lead || lead.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid lead");
      }
    }

    const { ...data } = args;
    const now = Date.now();

    const activityId = await ctx.db.insert("activities", {
      ...data,
      organizationId: user.organizationId,
      userId: user._id,
      occurredAt: data.occurredAt || now,
      createdAt: now,
      updatedAt: now,
    });

    if (args.dealId) {
      await ctx.db.patch(args.dealId, {
        lastActivityAt: now,
        updatedAt: now,
      });
    }

    return activityId;
  },
});

export const update = mutation({
  args: {
    id: v.id("activities"),
    type: v.optional(activityType),
    subject: v.optional(v.string()),
    description: v.optional(v.string()),
    occurredAt: v.optional(v.number()),
    duration: v.optional(v.number()),
    outcome: v.optional(outcome),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const activity = await ctx.db.get(args.id);
    if (!activity || activity.deletedAt || activity.organizationId !== user.organizationId) {
      throw new ConvexError("Activity not found");
    }

    if (activity.userId !== user._id && user.role !== "ADMIN") {
      throw new ConvexError("Permission denied");
    }

    const { id, ...updateData } = args;
    const now = Date.now();

    await ctx.db.patch(id, {
      ...updateData,
      editedAt: now,
      updatedAt: now,
    });

    return id;
  },
});

export const remove = mutation({
  args: {
    id: v.id("activities"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const activity = await ctx.db.get(args.id);
    if (!activity || activity.deletedAt || activity.organizationId !== user.organizationId) {
      throw new ConvexError("Activity not found");
    }

    if (activity.userId !== user._id && user.role !== "ADMIN") {
      throw new ConvexError("Permission denied");
    }

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});
