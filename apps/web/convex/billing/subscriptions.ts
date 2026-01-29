import { query, mutation } from "../_generated/server";
import { v } from "convex/values";
import { Id } from "../_generated/dataModel";

export const getByOrganization = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, { organizationId }) => {
    return await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();
  },
});

export const getSubscriptionWithLimits = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, { organizationId }) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    if (!subscription) {
      return null;
    }

    const planLimits = await ctx.db
      .query("planLimits")
      .withIndex("by_plan", (q) => q.eq("plan", subscription.plan))
      .first();

    const overrides = await ctx.db
      .query("featureOverrides")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .collect();

    const overrideMap: Record<string, unknown> = {};
    for (const override of overrides) {
      if (!override.expiresAt || override.expiresAt > Date.now()) {
        overrideMap[override.feature] = override.value;
      }
    }

    return {
      subscription,
      planLimits,
      overrides: overrideMap,
    };
  },
});

export const updateSeatsUsed = mutation({
  args: { 
    organizationId: v.id("organizations"),
    seatsUsed: v.number(),
  },
  handler: async (ctx, { organizationId, seatsUsed }) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    if (!subscription) {
      throw new Error("Subscription not found");
    }

    await ctx.db.patch(subscription._id, {
      seatsUsed,
      updatedAt: Date.now(),
    });
  },
});

export const getTrialInfo = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, { organizationId }) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    if (!subscription || !subscription.isTrialing) {
      return null;
    }

    const now = Date.now();
    const trialEndsAt = subscription.trialEndsAt || 0;
    const daysRemaining = Math.max(0, Math.ceil((trialEndsAt - now) / (24 * 60 * 60 * 1000)));

    return {
      isTrialing: true,
      trialEndsAt,
      daysRemaining,
      hasExpired: now > trialEndsAt,
    };
  },
});

export const getBillingOverview = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, { organizationId }) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    if (!subscription) {
      return null;
    }

    const activeUsers = await ctx.db
      .query("users")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const contacts = await ctx.db
      .query("contacts")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const pipelines = await ctx.db
      .query("dealStages")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .collect();
    const uniquePipelines = new Set(pipelines.map(p => p.organizationId)).size;

    const leadLists = await ctx.db
      .query("leadLists")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const forms = await ctx.db
      .query("forms")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .collect();

    const planLimits = await ctx.db
      .query("planLimits")
      .withIndex("by_plan", (q) => q.eq("plan", subscription.plan))
      .first();

    return {
      subscription,
      usage: {
        seats: { used: activeUsers.length, limit: subscription.seatsIncluded },
        contacts: { used: contacts.length, limit: planLimits?.maxContacts ?? -1 },
        deals: { used: deals.length, limit: planLimits?.maxDeals ?? -1 },
        pipelines: { used: uniquePipelines, limit: planLimits?.maxPipelines ?? -1 },
        leadLists: { used: leadLists.length, limit: planLimits?.maxLeadLists ?? -1 },
        forms: { used: forms.length, limit: planLimits?.maxForms ?? -1 },
      },
      planLimits,
    };
  },
});
