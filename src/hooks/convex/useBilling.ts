"use client";

import { useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

/**
 * Hook to get billing overview for current organization
 */
export function useBillingOverview(organizationId: Id<"organizations"> | undefined) {
  return useQuery(
    api.billing.subscriptions.getBillingOverview,
    organizationId ? { organizationId } : "skip"
  );
}

/**
 * Hook to get subscription with limits
 */
export function useSubscriptionWithLimits(organizationId: Id<"organizations"> | undefined) {
  return useQuery(
    api.billing.subscriptions.getSubscriptionWithLimits,
    organizationId ? { organizationId } : "skip"
  );
}

/**
 * Hook to get trial info
 */
export function useTrialInfo(organizationId: Id<"organizations"> | undefined) {
  return useQuery(
    api.billing.subscriptions.getTrialInfo,
    organizationId ? { organizationId } : "skip"
  );
}

/**
 * Hook to get all plan limits for comparison
 */
export function usePlanLimits() {
  return useQuery(api.billing.planLimits.getAllPlanLimits, {});
}

/**
 * Hook to check if org can add a resource (for limit enforcement)
 */
export function useCanAddResource(
  organizationId: Id<"organizations"> | undefined,
  resource: "contacts" | "deals" | "pipelines" | "leadLists" | "forms" | "users"
) {
  return useQuery(
    api.billing.limits.canAddResource,
    organizationId ? { organizationId, resource } : "skip"
  );
}

/**
 * Hook to get all resource usage
 */
export function useResourceUsage(organizationId: Id<"organizations"> | undefined) {
  return useQuery(
    api.billing.limits.getResourceUsage,
    organizationId ? { organizationId } : "skip"
  );
}

/**
 * Hook to check feature access
 */
export function useHasFeature(
  organizationId: Id<"organizations"> | undefined,
  feature: string
) {
  return useQuery(
    api.billing.features.hasFeature,
    organizationId ? { organizationId, feature } : "skip"
  );
}

/**
 * Hook to get all features for org
 */
export function useAllFeatures(organizationId: Id<"organizations"> | undefined) {
  return useQuery(
    api.billing.features.getAllFeatures,
    organizationId ? { organizationId } : "skip"
  );
}

/**
 * Hook to create a checkout session
 */
export function useCreateCheckout() {
  const createCheckout = useAction(api.billing.checkout.createCheckoutSession);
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
        const result = await createCheckout(args);
        return result;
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

/**
 * Hook to create a portal session (for managing subscription)
 */
export function useCreatePortal() {
  const createPortal = useAction(api.billing.checkout.createPortalSession);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openPortal = useCallback(
    async (args: { customerId: string; returnUrl: string }) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await createPortal(args);
        return result;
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

/**
 * Hook to update subscription seats
 */
export function useUpdateSeats() {
  const updateSeats = useAction(api.billing.checkout.updateSubscriptionSeats);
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
        const result = await updateSeats(args);
        return result;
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

/**
 * Hook to cancel subscription
 */
export function useCancelSubscription() {
  const cancelSub = useAction(api.billing.checkout.cancelSubscription);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancel = useCallback(
    async (subscriptionId: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await cancelSub({ subscriptionId });
        return result;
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

// Computed helpers

/**
 * Computes whether a trial is expiring soon (within 3 days)
 */
export function isTrialExpiringSoon(trialInfo: { daysRemaining: number } | null | undefined): boolean {
  return !!trialInfo && trialInfo.daysRemaining <= 3 && trialInfo.daysRemaining > 0;
}

/**
 * Computes whether the org is approaching a limit (80%+)
 */
export function isApproachingLimit(used: number, limit: number): boolean {
  if (limit === -1) return false; // Unlimited
  return used >= limit * 0.8;
}

/**
 * Computes usage percentage
 */
export function getUsagePercentage(used: number, limit: number): number {
  if (limit === -1) return 0; // Unlimited shows as 0%
  if (limit === 0) return used > 0 ? 100 : 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

/**
 * Format limit display (handles unlimited)
 */
export function formatLimit(limit: number): string {
  return limit === -1 ? "Unlimited" : limit.toLocaleString();
}

/**
 * Plan display names
 */
export const PLAN_DISPLAY_NAMES: Record<string, string> = {
  STARTER: "Starter",
  PRO: "Pro",
  PREMIUM: "Premium",
};

/**
 * Plan descriptions
 */
export const PLAN_DESCRIPTIONS: Record<string, string> = {
  STARTER: "For individuals getting started",
  PRO: "For growing sales teams",
  PREMIUM: "For large organizations",
};

/**
 * Plan pricing (for display only - actual pricing comes from Creem)
 */
export const PLAN_PRICING: Record<string, { price: number; unit: string }> = {
  STARTER: { price: 0, unit: "forever" },
  PRO: { price: 10, unit: "per user/month" },
  PREMIUM: { price: 0, unit: "contact sales" }, // TBD
};
