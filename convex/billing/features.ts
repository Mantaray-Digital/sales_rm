import { query } from "../_generated/server";
import { v } from "convex/values";

type FeatureKey = 
  | "hasApiAccess"
  | "hasCustomFields"
  | "hasPlaybooks"
  | "hasEmailSequences"
  | "hasApprovals"
  | "hasIntegrations"
  | "hasAuditLogs"
  | "hasSso"
  | "hasWhiteLabel";

export const hasFeature = query({
  args: {
    organizationId: v.id("organizations"),
    feature: v.string(),
  },
  handler: async (ctx, { organizationId, feature }) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    if (!subscription) {
      return { enabled: false, reason: "No subscription found", plan: null };
    }

    const override = await ctx.db
      .query("featureOverrides")
      .withIndex("by_organization_feature", (q) => 
        q.eq("organizationId", organizationId).eq("feature", feature)
      )
      .first();

    if (override && (!override.expiresAt || override.expiresAt > Date.now())) {
      return { 
        enabled: Boolean(override.value), 
        source: "override" as const,
        plan: subscription.plan,
        reason: override.reason,
      };
    }

    const planLimits = await ctx.db
      .query("planLimits")
      .withIndex("by_plan", (q) => q.eq("plan", subscription.plan))
      .first();

    if (!planLimits) {
      return { enabled: false, reason: "Plan limits not configured", plan: subscription.plan };
    }

    let enabled = false;
    switch (feature as FeatureKey) {
      case "hasApiAccess": enabled = planLimits.hasApiAccess; break;
      case "hasCustomFields": enabled = planLimits.hasCustomFields; break;
      case "hasPlaybooks": enabled = planLimits.hasPlaybooks; break;
      case "hasEmailSequences": enabled = planLimits.hasEmailSequences; break;
      case "hasApprovals": enabled = planLimits.hasApprovals; break;
      case "hasIntegrations": enabled = planLimits.hasIntegrations; break;
      case "hasAuditLogs": enabled = planLimits.hasAuditLogs; break;
      case "hasSso": enabled = planLimits.hasSso; break;
      case "hasWhiteLabel": enabled = planLimits.hasWhiteLabel; break;
      default: enabled = false;
    }

    return { 
      enabled, 
      source: "plan" as const,
      plan: subscription.plan,
    };
  },
});

export const getAllFeatures = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, { organizationId }) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    if (!subscription) {
      return {
        plan: null,
        features: {
          hasApiAccess: false,
          hasCustomFields: false,
          hasPlaybooks: false,
          hasEmailSequences: false,
          hasApprovals: false,
          hasIntegrations: false,
          hasAuditLogs: false,
          hasSso: false,
          hasWhiteLabel: false,
        },
      };
    }

    const planLimits = await ctx.db
      .query("planLimits")
      .withIndex("by_plan", (q) => q.eq("plan", subscription.plan))
      .first();

    const overrides = await ctx.db
      .query("featureOverrides")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .collect();

    const now = Date.now();
    const overrideMap: Record<string, boolean> = {};
    for (const override of overrides) {
      if (!override.expiresAt || override.expiresAt > now) {
        overrideMap[override.feature] = Boolean(override.value);
      }
    }

    const features = {
      hasApiAccess: overrideMap.hasApiAccess ?? planLimits?.hasApiAccess ?? false,
      hasCustomFields: overrideMap.hasCustomFields ?? planLimits?.hasCustomFields ?? false,
      hasPlaybooks: overrideMap.hasPlaybooks ?? planLimits?.hasPlaybooks ?? false,
      hasEmailSequences: overrideMap.hasEmailSequences ?? planLimits?.hasEmailSequences ?? false,
      hasApprovals: overrideMap.hasApprovals ?? planLimits?.hasApprovals ?? false,
      hasIntegrations: overrideMap.hasIntegrations ?? planLimits?.hasIntegrations ?? false,
      hasAuditLogs: overrideMap.hasAuditLogs ?? planLimits?.hasAuditLogs ?? false,
      hasSso: overrideMap.hasSso ?? planLimits?.hasSso ?? false,
      hasWhiteLabel: overrideMap.hasWhiteLabel ?? planLimits?.hasWhiteLabel ?? false,
    };

    return {
      plan: subscription.plan,
      isTrialing: subscription.isTrialing,
      features,
    };
  },
});
