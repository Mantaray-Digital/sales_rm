import { query } from "../_generated/server";
import { v } from "convex/values";

type ResourceType = "contacts" | "deals" | "pipelines" | "leadLists" | "forms" | "emailSequences" | "users";

const RESOURCE_TO_LIMIT_KEY: Record<ResourceType, string> = {
  contacts: "maxContacts",
  deals: "maxDeals",
  pipelines: "maxPipelines",
  leadLists: "maxLeadLists",
  forms: "maxForms",
  emailSequences: "maxEmailSequences",
  users: "maxSeats",
};

export const canAddResource = query({
  args: {
    organizationId: v.id("organizations"),
    resource: v.string(),
  },
  handler: async (ctx, { organizationId, resource }) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    if (!subscription) {
      return {
        allowed: false,
        reason: "No subscription found",
        upgradeRequired: true,
      };
    }

    const planLimits = await ctx.db
      .query("planLimits")
      .withIndex("by_plan", (q) => q.eq("plan", subscription.plan))
      .first();

    const override = await ctx.db
      .query("featureOverrides")
      .withIndex("by_organization_feature", (q) => 
        q.eq("organizationId", organizationId).eq("feature", RESOURCE_TO_LIMIT_KEY[resource as ResourceType] || resource)
      )
      .first();

    let limit: number;
    if (override && (!override.expiresAt || override.expiresAt > Date.now())) {
      limit = override.value as number;
    } else if (planLimits) {
      const limitKey = RESOURCE_TO_LIMIT_KEY[resource as ResourceType];
      switch (limitKey) {
        case "maxContacts": limit = planLimits.maxContacts; break;
        case "maxDeals": limit = planLimits.maxDeals; break;
        case "maxPipelines": limit = planLimits.maxPipelines; break;
        case "maxLeadLists": limit = planLimits.maxLeadLists; break;
        case "maxForms": limit = planLimits.maxForms; break;
        case "maxEmailSequences": limit = planLimits.maxEmailSequences; break;
        case "maxSeats": limit = planLimits.maxSeats; break;
        default: limit = -1;
      }
    } else {
      limit = -1;
    }

    if (limit === -1) {
      return { allowed: true, limit: -1, current: 0, upgradeRequired: false };
    }

    let currentCount = 0;

    switch (resource) {
      case "contacts":
        currentCount = (await ctx.db
          .query("contacts")
          .withIndex("by_organization_deleted", (q) => 
            q.eq("organizationId", organizationId).eq("deletedAt", undefined)
          )
          .collect()).length;
        break;

      case "deals":
        currentCount = (await ctx.db
          .query("deals")
          .withIndex("by_organization_deleted", (q) => 
            q.eq("organizationId", organizationId).eq("deletedAt", undefined)
          )
          .collect()).length;
        break;

      case "pipelines":
        currentCount = 1;
        break;

      case "leadLists":
        currentCount = (await ctx.db
          .query("leadLists")
          .withIndex("by_organization_deleted", (q) => 
            q.eq("organizationId", organizationId).eq("deletedAt", undefined)
          )
          .collect()).length;
        break;

      case "forms":
        currentCount = (await ctx.db
          .query("forms")
          .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
          .collect()).length;
        break;

      case "users":
        currentCount = (await ctx.db
          .query("users")
          .withIndex("by_organization_deleted", (q) => 
            q.eq("organizationId", organizationId).eq("deletedAt", undefined)
          )
          .collect()).length;
        break;

      default:
        return { allowed: true, limit: -1, current: 0, upgradeRequired: false };
    }

    const allowed = currentCount < limit;

    return {
      allowed,
      current: currentCount,
      limit,
      upgradeRequired: !allowed,
      reason: !allowed ? `${resource} limit reached (${currentCount}/${limit})` : undefined,
    };
  },
});

export const getResourceUsage = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, { organizationId }) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    const planLimits = subscription
      ? await ctx.db
          .query("planLimits")
          .withIndex("by_plan", (q) => q.eq("plan", subscription.plan))
          .first()
      : null;

    const contacts = (await ctx.db
      .query("contacts")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", organizationId).eq("deletedAt", undefined)
      )
      .collect()).length;

    const deals = (await ctx.db
      .query("deals")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", organizationId).eq("deletedAt", undefined)
      )
      .collect()).length;

    const leadLists = (await ctx.db
      .query("leadLists")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", organizationId).eq("deletedAt", undefined)
      )
      .collect()).length;

    const forms = (await ctx.db
      .query("forms")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .collect()).length;

    const users = (await ctx.db
      .query("users")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", organizationId).eq("deletedAt", undefined)
      )
      .collect()).length;

    return {
      contacts: { current: contacts, limit: planLimits?.maxContacts ?? -1 },
      deals: { current: deals, limit: planLimits?.maxDeals ?? -1 },
      pipelines: { current: 1, limit: planLimits?.maxPipelines ?? -1 },
      leadLists: { current: leadLists, limit: planLimits?.maxLeadLists ?? -1 },
      forms: { current: forms, limit: planLimits?.maxForms ?? -1 },
      seats: { current: users, limit: subscription?.seatsIncluded ?? 1 },
    };
  },
});
