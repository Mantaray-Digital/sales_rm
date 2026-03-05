"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

export type ActivityType = "CALL" | "EMAIL" | "MEETING" | "NOTE" | "STAGE_CHANGE" | "VALUE_CHANGE" | "DEAL_WON" | "DEAL_LOST" | "DEAL_CREATED" | "STATUS_CHANGE" | "DEAL_REOPENED" | "LEAD_CREATED" | "LEAD_SNOOZED" | "LEAD_LOST" | "LEAD_CONVERTED_TO_CONTACT" | "LEAD_CONVERTED_TO_DEAL" | "BULK_IMPORT" | "TASK_CREATED";
type Outcome = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

type ActivityListParams = {
  page?: number;
  limit?: number;
  type?: ActivityType;
  contactId?: Id<"contacts">;
  dealId?: Id<"deals">;
  accountId?: Id<"accounts">;
};

export function useActivities(params?: ActivityListParams) {
  const sessionId = useSessionId();
  return useQuery(
    api.activities.queries.list,
    sessionId ? { sessionId, ...params } : "skip"
  );
}

export function useActivity(id: Id<"activities"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.activities.queries.getById,
    sessionId && id ? { sessionId, id } : "skip"
  );
}

export function useContactActivities(contactId: Id<"contacts"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.activities.queries.list,
    sessionId && contactId ? { sessionId, contactId } : "skip"
  );
}

export function useDealActivities(dealId: Id<"deals"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.activities.queries.byDeal,
    sessionId && dealId ? { sessionId, dealId } : "skip"
  );
}

export function useLeadActivities(leadId: Id<"leads"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.activities.queries.list,
    sessionId && leadId ? { sessionId, leadId } : "skip"
  );
}

type CreateActivityData = {
  type: ActivityType;
  subject: string;
  description?: string;
  contactId?: Id<"contacts">;
  dealId?: Id<"deals">;
  accountId?: Id<"accounts">;
  outcome?: Outcome;
  duration?: number;
  scheduledAt?: number;
};

export function useCreateActivity() {
  const createMutation = useMutation(api.activities.mutations.create);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createActivity = useCallback(
    async (data: CreateActivityData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation({ sessionId, ...data });
        analytics.activities.logged(result, data.type);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create activity";
        setError(message);
        analytics.activities.logFailed(message, data.type);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, sessionId]
  );

  return { createActivity, isLoading, error };
}

type UpdateActivityData = Partial<CreateActivityData>;

export function useUpdateActivity() {
  const updateMutation = useMutation(api.activities.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const updateActivity = useCallback(
    async (id: Id<"activities">, data: UpdateActivityData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await updateMutation({ sessionId, id, ...data });
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, sessionId]
  );

  return { updateActivity, isLoading };
}

export function useDeleteActivity() {
  const deleteMutation = useMutation(api.activities.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteActivity = useCallback(
    async (id: Id<"activities">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await deleteMutation({ sessionId, id });
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, sessionId]
  );

  return { deleteActivity, isLoading };
}
