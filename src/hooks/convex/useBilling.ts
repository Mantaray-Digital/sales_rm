"use client";

import { useQuery, useAction } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

// `api.billing.*` resolution through Convex's FilterApi triggers TS2589 against
// our 60-table schema. Use direct function references with explicit shapes,
// mirroring the workaround in useAuth.ts.

type OrgIdArgs = { organizationId: Id<"organizations"> };

interface SubscriptionDoc {
  _id: Id<"subscriptions">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  plan: "STARTER" | "PRO" | "PREMIUM";
  status: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED" | "EXPIRED";
  isTrialing: boolean;
  trialEndsAt?: number;
  seatsIncluded: number;
  seatsUsed: number;
  currentPeriodEnd?: number;
  cancelAtPeriodEnd: boolean;
  creemCustomerId?: string;
  creemSubscriptionId?: string;
  creemItemId?: string;
  creemPriceId?: string;
  createdAt: number;
  updatedAt: number;
}

interface PlanLimitsDoc {
  _id: Id<"planLimits">;
  plan: "STARTER" | "PRO" | "PREMIUM";
  contacts: number;
  deals: number;
  pipelines: number;
  leadLists: number;
  forms: number;
  users: number;
  features: Record<string, unknown>;
}

interface BillingOverviewUsageEntry {
  used: number;
  limit: number;
}

interface BillingOverview {
  subscription: SubscriptionDoc;
  planLimits: PlanLimitsDoc | null;
  usage: {
    seats: BillingOverviewUsageEntry;
    contacts: BillingOverviewUsageEntry;
    deals: BillingOverviewUsageEntry;
    pipelines: BillingOverviewUsageEntry;
    leadLists: BillingOverviewUsageEntry;
    forms: BillingOverviewUsageEntry;
  };
}

interface SubscriptionWithLimits {
  subscription: SubscriptionDoc;
  planLimits: PlanLimitsDoc | null;
  overrides: Record<string, unknown>;
}

interface TrialInfo {
  isTrialing: true;
  trialEndsAt: number;
  daysRemaining: number;
  hasExpired: boolean;
}

interface UsageEntry {
  current: number;
  limit: number;
}

interface ResourceUsage {
  contacts: UsageEntry;
  deals: UsageEntry;
  pipelines: UsageEntry;
  leadLists: UsageEntry;
  forms: UsageEntry;
  seats: UsageEntry;
}

interface CanAddResourceResult {
  allowed: boolean;
  current?: number;
  limit?: number;
  reason?: string;
  upgradeRequired: boolean;
}

const billingOverviewRef = makeFunctionReference<"query", OrgIdArgs, BillingOverview | null>(
  "billing/subscriptions:getBillingOverview"
);
const subscriptionWithLimitsRef = makeFunctionReference<"query", OrgIdArgs, SubscriptionWithLimits | null>(
  "billing/subscriptions:getSubscriptionWithLimits"
);
const trialInfoRef = makeFunctionReference<"query", OrgIdArgs, TrialInfo | null>(
  "billing/subscriptions:getTrialInfo"
);
const allPlanLimitsRef = makeFunctionReference<"query", Record<string, never>, PlanLimitsDoc[]>(
  "billing/planLimits:getAllPlanLimits"
);
const canAddResourceRef = makeFunctionReference<
  "query",
  OrgIdArgs & { resource: "contacts" | "deals" | "pipelines" | "leadLists" | "forms" | "users" },
  CanAddResourceResult
>("billing/limits:canAddResource");
const resourceUsageRef = makeFunctionReference<"query", OrgIdArgs, ResourceUsage>(
  "billing/limits:getResourceUsage"
);
const hasFeatureRef = makeFunctionReference<"query", OrgIdArgs & { feature: string }, boolean>(
  "billing/features:hasFeature"
);
const allFeaturesRef = makeFunctionReference<"query", OrgIdArgs, Record<string, unknown>>(
  "billing/features:getAllFeatures"
);

const createCheckoutSessionRef = makeFunctionReference<
  "action",
  OrgIdArgs & {
    productId: string;
    seats: number;
    successUrl: string;
    cancelUrl?: string;
    customerEmail?: string;
    customerName?: string;
  },
  { checkoutUrl: string; checkoutId: string }
>("billing/checkout:createCheckoutSession");

const createPortalSessionRef = makeFunctionReference<
  "action",
  { customerId: string; returnUrl: string },
  { portalUrl: string }
>("billing/checkout:createPortalSession");

const updateSubscriptionSeatsRef = makeFunctionReference<
  "action",
  { subscriptionId: string; itemId: string; priceId: string; newSeats: number },
  { subscriptionId: string; newSeats: number }
>("billing/checkout:updateSubscriptionSeats");

const cancelSubscriptionRef = makeFunctionReference<
  "action",
  { subscriptionId: string },
  { success: boolean }
>("billing/checkout:cancelSubscription");

export function useBillingOverview(organizationId: Id<"organizations"> | undefined) {
  return useQuery(billingOverviewRef, organizationId ? { organizationId } : "skip");
}

export function useSubscriptionWithLimits(organizationId: Id<"organizations"> | undefined) {
  return useQuery(subscriptionWithLimitsRef, organizationId ? { organizationId } : "skip");
}

export function useTrialInfo(organizationId: Id<"organizations"> | undefined) {
  return useQuery(trialInfoRef, organizationId ? { organizationId } : "skip");
}

export function usePlanLimits() {
  return useQuery(allPlanLimitsRef, {});
}

export function useCanAddResource(
  organizationId: Id<"organizations"> | undefined,
  resource: "contacts" | "deals" | "pipelines" | "leadLists" | "forms" | "users"
) {
  return useQuery(canAddResourceRef, organizationId ? { organizationId, resource } : "skip");
}

export function useResourceUsage(organizationId: Id<"organizations"> | undefined) {
  return useQuery(resourceUsageRef, organizationId ? { organizationId } : "skip");
}

export function useHasFeature(
  organizationId: Id<"organizations"> | undefined,
  feature: string
) {
  return useQuery(hasFeatureRef, organizationId ? { organizationId, feature } : "skip");
}

export function useAllFeatures(organizationId: Id<"organizations"> | undefined) {
  return useQuery(allFeaturesRef, organizationId ? { organizationId } : "skip");
}

export function useCreateCheckout() {
  const createCheckout = useAction(createCheckoutSessionRef);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkout = useCallback(
    async (args: {
      organizationId: Id<"organizations">;
      productId: string;
      seats: number;
      successUrl: string;
      cancelUrl?: string;
      customerEmail?: string;
      customerName?: string;
    }) => {
      setIsLoading(true);
      setError(null);
      try {
        return await createCheckout(args);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Checkout failed";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createCheckout]
  );

  return { checkout, isLoading, error };
}

export function useCreatePortal() {
  const createPortal = useAction(createPortalSessionRef);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openPortal = useCallback(
    async (args: { customerId: string; returnUrl: string }) => {
      setIsLoading(true);
      setError(null);
      try {
        return await createPortal(args);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to open portal";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createPortal]
  );

  return { openPortal, isLoading, error };
}

export function useUpdateSeats() {
  const updateSeats = useAction(updateSubscriptionSeatsRef);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = useCallback(
    async (args: {
      subscriptionId: string;
      itemId: string;
      priceId: string;
      newSeats: number;
    }) => {
      setIsLoading(true);
      setError(null);
      try {
        return await updateSeats(args);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update seats";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateSeats]
  );

  return { updateSeats: update, isLoading, error };
}

export function useCancelSubscription() {
  const cancelSub = useAction(cancelSubscriptionRef);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancel = useCallback(
    async (subscriptionId: string) => {
      setIsLoading(true);
      setError(null);
      try {
        return await cancelSub({ subscriptionId });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to cancel subscription";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [cancelSub]
  );

  return { cancel, isLoading, error };
}

export function isTrialExpiringSoon(trialInfo: { daysRemaining: number } | null | undefined): boolean {
  return !!trialInfo && trialInfo.daysRemaining <= 3 && trialInfo.daysRemaining > 0;
}

export function isApproachingLimit(used: number, limit: number): boolean {
  if (limit === -1) return false;
  return used >= limit * 0.8;
}

export function getUsagePercentage(used: number, limit: number): number {
  if (limit === -1) return 0;
  if (limit === 0) return used > 0 ? 100 : 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

export function formatLimit(limit: number): string {
  return limit === -1 ? "Unlimited" : limit.toLocaleString();
}

export const PLAN_DISPLAY_NAMES: Record<string, string> = {
  STARTER: "Starter",
  PRO: "Pro",
  PREMIUM: "Premium",
};

export const PLAN_DESCRIPTIONS: Record<string, string> = {
  STARTER: "For individuals getting started",
  PRO: "For growing sales teams",
  PREMIUM: "For large organizations",
};

export const PLAN_PRICING: Record<string, { price: number; unit: string }> = {
  STARTER: { price: 0, unit: "forever" },
  PRO: { price: 10, unit: "per user/month" },
  PREMIUM: { price: 0, unit: "contact sales" },
};
