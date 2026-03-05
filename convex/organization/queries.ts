import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const get = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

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
