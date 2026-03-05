import { v } from "convex/values";
import { query, internalQuery } from "../_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";


export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const user = await ctx.db.get(userId);
    if (!user || user.deletedAt) return null;

    const organization = await ctx.db.get(user.organizationId);

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .first();

    let customRole = null;
    let permissions: Array<{ permission: string; scope: string }> = [];
    if (user.customRoleId) {
      customRole = await ctx.db.get(user.customRoleId);
      if (customRole) {
        const rolePermissions = await ctx.db
          .query("rolePermissions")
          .withIndex("by_role", (q) => q.eq("roleId", customRole!._id))
          .collect();
        permissions = rolePermissions.map((p) => ({
          permission: p.permission,
          scope: p.scope,
        }));
      }
    }

    let team = null;
    if (user.teamId) {
      team = await ctx.db.get(user.teamId);
    }

    return {
      _id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
      teamId: user.teamId,
      avatarUrl: user.avatarUrl,
      isOwner: user.isOwner,
      hasCompletedOnboarding: user.hasCompletedOnboarding ?? false,
      createdAt: user.createdAt,
      organization: organization ? {
        _id: organization._id,
        name: organization.name,
        status: organization.status,
        isLocked: organization.isLocked ?? false,
      } : null,
      subscription: subscription ? {
        _id: subscription._id,
        plan: subscription.plan,
        status: subscription.status,
        isTrialing: subscription.isTrialing,
        trialEndsAt: subscription.trialEndsAt,
        seatsIncluded: subscription.seatsIncluded,
        seatsUsed: subscription.seatsUsed,
        currentPeriodEnd: subscription.currentPeriodEnd,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      } : null,
      customRole: customRole ? {
        _id: customRole._id,
        name: customRole.name,
        permissions,
      } : null,
      team: team ? {
        _id: team._id,
        name: team.name,
      } : null,
    };
  },
});

export const validateResetToken = query({
  args: {
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const resetRecord = await ctx.db
      .query("passwordResets")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!resetRecord) {
      return { valid: false, message: "Invalid reset token" };
    }

    if (resetRecord.usedAt) {
      return { valid: false, message: "This reset token has already been used" };
    }

    if (Date.now() > resetRecord.expiresAt) {
      return { valid: false, message: "Reset token has expired" };
    }

    return { valid: true, email: resetRecord.email };
  },
});

// ---------------------------------------------------------------------------
// Internal query used by ConvexCredentials authorize handler
// ---------------------------------------------------------------------------

export const getUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .first();
  },
});
