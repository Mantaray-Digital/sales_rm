import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.optional(v.string()),
    timezone: v.optional(v.string()),
    currency: v.optional(v.string()),
    dateFormat: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
    billingEmail: v.optional(v.string()),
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
      throw new ConvexError("Only admins can update organization settings");
    }

    const organization = await ctx.db.get(user.organizationId);
    if (!organization) {
      throw new ConvexError("Organization not found");
    }

    const { sessionId, ...updateData } = args;

    const updates: Record<string, unknown> = {
      updatedAt: Date.now(),
    };

    if (updateData.name !== undefined) updates.name = updateData.name;
    if (updateData.timezone !== undefined) updates.timezone = updateData.timezone;
    if (updateData.currency !== undefined) updates.currency = updateData.currency;
    if (updateData.dateFormat !== undefined) updates.dateFormat = updateData.dateFormat;
    if (updateData.logoUrl !== undefined) updates.logoUrl = updateData.logoUrl;
    if (updateData.billingEmail !== undefined) updates.billingEmail = updateData.billingEmail;

    await ctx.db.patch(user.organizationId, updates);

    return { success: true };
  },
});
