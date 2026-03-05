import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";

export const get = query({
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

    const organization = await ctx.db.get(user.organizationId);
    if (!organization) {
      throw new ConvexError("Organization not found");
    }

    const users = await ctx.db
      .query("users")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const teams = await ctx.db
      .query("teams")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    return {
      _id: organization._id,
      name: organization.name,
      timezone: organization.timezone ?? "UTC",
      currency: organization.currency ?? "USD",
      dateFormat: organization.dateFormat ?? "MM/DD/YYYY",
      plan: organization.plan ?? "FREE",
      status: organization.status,
      userLimit: organization.userLimit ?? 5,
      logoUrl: organization.logoUrl ?? null,
      billingEmail: organization.billingEmail ?? null,
      createdAt: organization.createdAt,
      _count: {
        users: users.length,
        teams: teams.length,
      },
    };
  },
});
