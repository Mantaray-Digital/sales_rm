"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

// `api.organization.*` resolution through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.

export type Organization = {
  _id: Id<"organizations">;
  name: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  plan: string;
  status: string;
  userLimit: number;
  logoUrl: string | null;
  billingEmail: string | null;
  createdAt: number;
  _count: {
    users: number;
    teams: number;
  };
};

export type UpdateOrganizationData = {
  name?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  logoUrl?: string | null;
  billingEmail?: string | null;
};

type UpdateMutationArgs = {
  name?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  logoUrl?: string;
  billingEmail?: string;
} & Record<string, unknown>;

const getRef = makeFunctionReference<"query", Record<string, never>, Organization>(
  "organization/queries:get"
);
const updateRef = makeFunctionReference<"mutation", UpdateMutationArgs, { success: boolean }>(
  "organization/mutations:update"
);

export function useOrganization() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getRef, isAuthenticated ? {} : "skip");
}

export function useUpdateOrganization() {
  const updateMutation = useMutation(updateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateOrganization = useCallback(
    async (data: UpdateOrganizationData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        await updateMutation({
          ...data,
          logoUrl: data.logoUrl ?? undefined,
          billingEmail: data.billingEmail ?? undefined,
        });
        return { success: true };
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update organization";
        setError(message);
        return { success: false, error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateOrganization, isLoading, error };
}
