"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useSessionId } from "./useAuth";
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
  const sessionId = useSessionId();
  return useQuery(
    api.organization.queries.get,
    sessionId ? { sessionId } : "skip"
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
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateOrganization = useCallback(
    async (data: UpdateOrganizationData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        await updateMutation({
          sessionId,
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
    [updateMutation, sessionId]
  );

  return { updateOrganization, isLoading, error };
}
