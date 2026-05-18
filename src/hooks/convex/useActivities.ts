"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

// `api.activities.*` resolution through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.

export type ActivityType =
  | "CALL"
  | "EMAIL"
  | "MEETING"
  | "NOTE"
  | "STAGE_CHANGE"
  | "VALUE_CHANGE"
  | "DEAL_WON"
  | "DEAL_LOST"
  | "DEAL_CREATED"
  | "STATUS_CHANGE"
  | "DEAL_REOPENED"
  | "LEAD_CREATED"
  | "LEAD_SNOOZED"
  | "LEAD_LOST"
  | "LEAD_CONVERTED_TO_CONTACT"
  | "LEAD_CONVERTED_TO_DEAL"
  | "BULK_IMPORT"
  | "TASK_CREATED";

type Outcome = "POSITIVE" | "NEUTRAL" | "NEGATIVE";
type CallOutcome =
  | "CONNECTED"
  | "VOICEMAIL"
  | "NO_ANSWER"
  | "BUSY"
  | "WRONG_NUMBER"
  | "CALLBACK_REQUESTED";

export interface ActivityDoc {
  _id: Id<"activities">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  userId: Id<"users">;
  type: ActivityType;
  subject: string;
  description?: string;
  outcome?: Outcome;
  callOutcome?: CallOutcome;
  duration?: number;
  scheduledAt?: number;
  occurredAt: number;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
  dealId?: Id<"deals">;
  leadId?: Id<"leads">;
  createdAt: number;
  updatedAt?: number;
  editedAt?: number;
  deletedAt?: number;
}

interface UserLite {
  id: Id<"users">;
  name: string;
  avatarUrl?: string;
  email?: string;
}

export interface ActivityEnriched extends ActivityDoc {
  user: UserLite | null;
  contact: { id: Id<"contacts">; name: string } | null;
  account: { id: Id<"accounts">; name: string } | null;
  deal: { id: Id<"deals">; name: string } | null;
  lead: { id: Id<"leads">; name: string; company?: string } | null;
}

interface ActivityListResult {
  data: ActivityEnriched[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

interface ActivityByDealResult {
  data: ActivityEnriched[];
}

type ActivityListParams = {
  page?: number;
  limit?: number;
  type?: ActivityType;
  contactId?: Id<"contacts">;
  dealId?: Id<"deals">;
  accountId?: Id<"accounts">;
  leadId?: Id<"leads">;
} & Record<string, unknown>;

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
} & Record<string, unknown>;

type UpdateActivityData = Partial<CreateActivityData>;

const listRef = makeFunctionReference<"query", ActivityListParams, ActivityListResult>(
  "activities/queries:list"
);
const getByIdRef = makeFunctionReference<"query", { id: Id<"activities"> }, ActivityEnriched>(
  "activities/queries:getById"
);
const byDealRef = makeFunctionReference<
  "query",
  { dealId: Id<"deals">; limit?: number } & Record<string, unknown>,
  ActivityByDealResult
>("activities/queries:byDeal");

const createRef = makeFunctionReference<"mutation", CreateActivityData, Id<"activities">>(
  "activities/mutations:create"
);
const updateRef = makeFunctionReference<
  "mutation",
  UpdateActivityData & { id: Id<"activities"> },
  Id<"activities">
>("activities/mutations:update");
const removeRef = makeFunctionReference<
  "mutation",
  { id: Id<"activities"> },
  { success: boolean }
>("activities/mutations:remove");

export function useActivities(params?: ActivityListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? { ...params } : "skip");
}

export function useActivity(id: Id<"activities"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function useContactActivities(contactId: Id<"contacts"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated && contactId ? { contactId } : "skip");
}

export function useDealActivities(dealId: Id<"deals"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(byDealRef, isAuthenticated && dealId ? { dealId } : "skip");
}

export function useLeadActivities(leadId: Id<"leads"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated && leadId ? { leadId } : "skip");
}

export function useCreateActivity() {
  const createMutation = useMutation(createRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createActivity = useCallback(
    async (data: CreateActivityData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation(data);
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
    [createMutation, isAuthenticated]
  );

  return { createActivity, isLoading, error };
}

export function useUpdateActivity() {
  const updateMutation = useMutation(updateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateActivity = useCallback(
    async (id: Id<"activities">, data: UpdateActivityData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await updateMutation({ id, ...data });
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateActivity, isLoading };
}

export function useDeleteActivity() {
  const deleteMutation = useMutation(removeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteActivity = useCallback(
    async (id: Id<"activities">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await deleteMutation({ id });
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteActivity, isLoading };
}
