import { internalMutation, mutation, query } from "../_generated/server";
import { v } from "convex/values";

type PlanTier = "STARTER" | "PRO" | "PREMIUM";

interface PlanLimitConfig {
  plan: PlanTier;
  maxSeats: number;
  maxContacts: number;
  maxDeals: number;
  maxPipelines: number;
  maxLeadLists: number;
  maxForms: number;
  maxEmailSequences: number;
  maxStorageMb: number;
  auditLogRetentionDays: number;
  hasApiAccess: boolean;
  hasCustomFields: boolean;
  hasPlaybooks: boolean;
  hasEmailSequences: boolean;
  hasApprovals: boolean;
  hasIntegrations: boolean;
  hasAuditLogs: boolean;
  hasSso: boolean;
  hasWhiteLabel: boolean;
}

const PLAN_CONFIGS: PlanLimitConfig[] = [
  {
    plan: "STARTER",
    maxSeats: 1,
    maxContacts: 50,
    maxDeals: 100,
    maxPipelines: 1,
    maxLeadLists: 1,
    maxForms: 1,
    maxEmailSequences: 0,
    maxStorageMb: 100,
    auditLogRetentionDays: 0,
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
  {
    plan: "PRO",
    maxSeats: -1,
    maxContacts: -1,
    maxDeals: -1,
    maxPipelines: 5,
    maxLeadLists: 10,
    maxForms: 10,
    maxEmailSequences: -1,
    maxStorageMb: 5000,
    auditLogRetentionDays: 30,
    hasApiAccess: true,
    hasCustomFields: true,
    hasPlaybooks: true,
    hasEmailSequences: true,
    hasApprovals: false,
    hasIntegrations: false,
    hasAuditLogs: false,
    hasSso: false,
    hasWhiteLabel: false,
  },
  {
    plan: "PREMIUM",
    maxSeats: -1,
    maxContacts: -1,
    maxDeals: -1,
    maxPipelines: -1,
    maxLeadLists: -1,
    maxForms: -1,
    maxEmailSequences: -1,
    maxStorageMb: 50000,
    auditLogRetentionDays: 365,
    hasApiAccess: true,
    hasCustomFields: true,
    hasPlaybooks: true,
    hasEmailSequences: true,
    hasApprovals: true,
    hasIntegrations: true,
    hasAuditLogs: true,
    hasSso: true,
    hasWhiteLabel: true,
  },
];

export const seedPlanLimitsInternal = internalMutation({
  args: {},
  handler: async (ctx) => {
    for (const config of PLAN_CONFIGS) {
      const existing = await ctx.db
        .query("planLimits")
        .withIndex("by_plan", (q) => q.eq("plan", config.plan))
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          ...config,
          updatedAt: Date.now(),
        });
      } else {
        await ctx.db.insert("planLimits", {
          ...config,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    }

    return { success: true, plansSeeded: PLAN_CONFIGS.length };
  },
});

export const seedPlanLimits = mutation({
  args: {},
  handler: async (ctx) => {
    for (const config of PLAN_CONFIGS) {
      const existing = await ctx.db
        .query("planLimits")
        .withIndex("by_plan", (q) => q.eq("plan", config.plan))
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          ...config,
          updatedAt: Date.now(),
        });
      } else {
        await ctx.db.insert("planLimits", {
          ...config,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    }

    return { success: true, plansSeeded: PLAN_CONFIGS.length };
  },
});

export const getPlanLimits = query({
  args: { plan: v.union(v.literal("STARTER"), v.literal("PRO"), v.literal("PREMIUM")) },
  handler: async (ctx, { plan }) => {
    const limits = await ctx.db
      .query("planLimits")
      .withIndex("by_plan", (q) => q.eq("plan", plan))
      .first();

    if (!limits) {
      const fallback = PLAN_CONFIGS.find((p) => p.plan === plan);
      return fallback ?? PLAN_CONFIGS[0];
    }

    return limits;
  },
});

export const getAllPlanLimits = query({
  args: {},
  handler: async (ctx) => {
    const limits = await ctx.db.query("planLimits").collect();
    
    if (limits.length === 0) {
      return PLAN_CONFIGS;
    }

    return limits;
  },
});

export const TRIAL_DURATION_DAYS = 7;
export const TRIAL_SEATS_INCLUDED = 3;
