"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useCallback, useState } from "react";

export type Organization = {
  _id: string;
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

export function useOrganization() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.organization.queries.get,
    isAuthenticated ? {} : "skip"
  );
}

export type UpdateOrganizationData = {
  name?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  logoUrl?: string | null;
  billingEmail?: string | null;
};

export function useUpdateOrganization() {
  const updateMutation = useMutation(api.organization.mutations.update);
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
