"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

type LeadStatus = "ACTIVE" | "CONVERTED" | "LOST";
type Temperature = "HOT" | "WARM" | "COLD";
type Priority = "HIGH" | "MEDIUM" | "LOW";

type LeadListParams = {
  page?: number;
  limit?: number;
  search?: string;
  stageId?: Id<"leadStages">;
  ownerId?: Id<"users">;
  status?: LeadStatus;
  temperature?: Temperature;
  priority?: Priority;
  minScore?: number;
  maxScore?: number;
  tagId?: Id<"tags">;
  leadSourceId?: Id<"leadSources">;
};

export function useLeads(params?: LeadListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leads.queries.list,
    isAuthenticated ? { ...params } : "skip"
  );
}

export function useLead(id: Id<"leads"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leads.queries.getById,
    isAuthenticated && id ? { id } : "skip"
  );
}

export function useLeadPipeline() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leads.queries.pipeline,
    isAuthenticated ? {} : "skip"
  );
}

export function useLeadStats() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leads.queries.stats,
    isAuthenticated ? {} : "skip"
  );
}

type CreateLeadData = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  website?: string;
  stageId: Id<"leadStages">;
  ownerId?: Id<"users">;
  leadSourceId?: Id<"leadSources">;
  score?: number;
  temperature?: Temperature;
  priority?: Priority;
  notes?: string;
  customFields?: Record<string, unknown>;
  tagIds?: Id<"tags">[];
};

export function useCreateLead() {
  const createMutation = useMutation(api.leads.mutations.create);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createLead = useCallback(
    async (data: CreateLeadData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation({ ...data });
        analytics.leads.created(result);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create lead";
        setError(message);
        analytics.leads.createFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createLead, isLoading, error };
}

type UpdateLeadData = Partial<Omit<CreateLeadData, "stageId">> & {
  stageId?: Id<"leadStages">;
};

export function useUpdateLead() {
  const updateMutation = useMutation(api.leads.mutations.update);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateLead = useCallback(
    async (id: Id<"leads">, data: UpdateLeadData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ id, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update lead";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateLead, isLoading, error };
}

export function useDeleteLead() {
  const deleteMutation = useMutation(api.leads.mutations.remove);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteLead = useCallback(
    async (id: Id<"leads">) => {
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

  return { deleteLead, isLoading };
}

export function useMoveLeadStage() {
  const moveMutation = useMutation(api.leads.mutations.moveStage);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const moveLeadStage = useCallback(
    async (id: Id<"leads">, stageId: Id<"leadStages">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await moveMutation({ id, stageId });
      } finally {
        setIsLoading(false);
      }
    },
    [moveMutation, isAuthenticated]
  );

  return { moveLeadStage, isLoading };
}

export function useUpdateLeadScore() {
  const updateScoreMutation = useMutation(api.leads.mutations.updateScore);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateLeadScore = useCallback(
    async (id: Id<"leads">, score: number) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await updateScoreMutation({ id, score });
      } finally {
        setIsLoading(false);
      }
    },
    [updateScoreMutation, isAuthenticated]
  );

  return { updateLeadScore, isLoading };
}

export function useUpdateLeadOwner() {
  const updateOwnerMutation = useMutation(api.leads.mutations.updateOwner);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateLeadOwner = useCallback(
    async (id: Id<"leads">, ownerId: Id<"users">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await updateOwnerMutation({ id, ownerId });
      } finally {
        setIsLoading(false);
      }
    },
    [updateOwnerMutation, isAuthenticated]
  );

  return { updateLeadOwner, isLoading };
}

type ConvertToContactData = {
  accountId?: Id<"accounts">;
  createNewAccount?: boolean;
  accountName?: string;
};

export function useConvertLeadToContact() {
  const convertMutation = useMutation(api.leads.mutations.convertToContact);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const convertToContact = useCallback(
    async (id: Id<"leads">, data?: ConvertToContactData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await convertMutation({ id, ...data });
        analytics.leads.converted(id, 'contact');
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to convert lead";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [convertMutation, isAuthenticated]
  );

  return { convertToContact, isLoading, error };
}

type ConvertToDealData = {
  accountId?: Id<"accounts">;
  createNewAccount?: boolean;
  accountName?: string;
  dealName: string;
  dealValue?: number;
  dealStageId: Id<"dealStages">;
  expectedCloseDate?: number;
};

export function useConvertLeadToDeal() {
  const convertMutation = useMutation(api.leads.mutations.convertToDeal);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const convertToDeal = useCallback(
    async (id: Id<"leads">, data: ConvertToDealData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await convertMutation({ id, ...data });
        analytics.leads.converted(id, 'deal');
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to convert lead";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [convertMutation, isAuthenticated]
  );

  return { convertToDeal, isLoading, error };
}

export function useBulkMoveLeadStage() {
  const bulkMoveMutation = useMutation(api.leads.mutations.bulkMoveStage);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const bulkMoveLeadStage = useCallback(
    async (leadIds: Id<"leads">[], stageId: Id<"leadStages">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await bulkMoveMutation({ leadIds, stageId });
      } finally {
        setIsLoading(false);
      }
    },
    [bulkMoveMutation, isAuthenticated]
  );

  return { bulkMoveLeadStage, isLoading };
}

export function useBulkUpdateLeadOwner() {
  const bulkUpdateMutation = useMutation(api.leads.mutations.bulkUpdateOwner);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const bulkUpdateLeadOwner = useCallback(
    async (leadIds: Id<"leads">[], ownerId: Id<"users">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await bulkUpdateMutation({ leadIds, ownerId });
      } finally {
        setIsLoading(false);
      }
    },
    [bulkUpdateMutation, isAuthenticated]
  );

  return { bulkUpdateLeadOwner, isLoading };
}

export function useBulkDeleteLeads() {
  const bulkDeleteMutation = useMutation(api.leads.mutations.bulkDelete);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const bulkDeleteLeads = useCallback(
    async (leadIds: Id<"leads">[]) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await bulkDeleteMutation({ leadIds });
      } finally {
        setIsLoading(false);
      }
    },
    [bulkDeleteMutation, isAuthenticated]
  );

  return { bulkDeleteLeads, isLoading };
}

// Lead Stages hooks
export function useLeadStages() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leadStages.queries.list,
    isAuthenticated ? {} : "skip"
  );
}

export function useLeadStage(id: Id<"leadStages"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leadStages.queries.getById,
    isAuthenticated && id ? { id } : "skip"
  );
}

export function useCreateLeadStage() {
  const createMutation = useMutation(api.leadStages.mutations.create);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const createLeadStage = useCallback(
    async (data: { name: string; description?: string; color: string; isConvertible?: boolean }) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await createMutation({ ...data });
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createLeadStage, isLoading };
}

export function useUpdateLeadStage() {
  const updateMutation = useMutation(api.leadStages.mutations.update);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateLeadStage = useCallback(
    async (id: Id<"leadStages">, data: { name?: string; description?: string; color?: string; isConvertible?: boolean }) => {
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

  return { updateLeadStage, isLoading };
}

export function useDeleteLeadStage() {
  const deleteMutation = useMutation(api.leadStages.mutations.remove);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteLeadStage = useCallback(
    async (id: Id<"leadStages">) => {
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

  return { deleteLeadStage, isLoading };
}

export function useReorderLeadStages() {
  const reorderMutation = useMutation(api.leadStages.mutations.reorder);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const reorderLeadStages = useCallback(
    async (stageIds: Id<"leadStages">[]) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await reorderMutation({ stageIds });
      } finally {
        setIsLoading(false);
      }
    },
    [reorderMutation, isAuthenticated]
  );

  return { reorderLeadStages, isLoading };
}

type LostReason = "NOT_SUITABLE" | "BAD_TIMING" | "COMPETITOR" | "BUDGET" | "NO_RESPONSE" | "NOT_INTERESTED" | "DUPLICATE" | "INVALID_CONTACT" | "OTHER";

export function useMarkLeadAsLost() {
  const markAsLostMutation = useMutation(api.leads.mutations.markAsLost);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const markAsLost = useCallback(
    async (id: Id<"leads">, reason: LostReason, reasonOther?: string) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await markAsLostMutation({ id, reason, reasonOther });
        analytics.leads.lost(id);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to mark lead as lost";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [markAsLostMutation, isAuthenticated]
  );

  return { markAsLost, isLoading, error };
}

export function useSnoozeLead() {
  const snoozeMutation = useMutation(api.leads.mutations.snoozeLead);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const snoozeLead = useCallback(
    async (id: Id<"leads">, snoozeUntil: number, reason?: string, createTask?: boolean) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await snoozeMutation({ id, snoozeUntil, reason, createTask });
        analytics.leads.snoozed(id);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to snooze lead";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [snoozeMutation, isAuthenticated]
  );

  return { snoozeLead, isLoading, error };
}

type ActivityType = "CALL" | "EMAIL" | "MEETING" | "NOTE" | "STAGE_CHANGE" | "VALUE_CHANGE" | "DEAL_WON" | "DEAL_LOST" | "DEAL_CREATED" | "STATUS_CHANGE" | "DEAL_REOPENED" | "LEAD_CREATED" | "LEAD_SNOOZED" | "LEAD_LOST" | "LEAD_CONVERTED_TO_CONTACT" | "LEAD_CONVERTED_TO_DEAL" | "TASK_CREATED";
type CallOutcome = "CONNECTED" | "VOICEMAIL" | "NO_ANSWER" | "BUSY" | "WRONG_NUMBER" | "CALLBACK_REQUESTED";
type Outcome = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

type LogActivityData = {
  type: ActivityType;
  subject: string;
  description?: string;
  callOutcome?: CallOutcome;
  outcome?: Outcome;
  duration?: number;
  occurredAt?: number;
};

export function useLogLeadActivity() {
  const logActivityMutation = useMutation(api.leads.mutations.logActivity);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logActivity = useCallback(
    async (leadId: Id<"leads">, data: LogActivityData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await logActivityMutation({ leadId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to log activity";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [logActivityMutation, isAuthenticated]
  );

  return { logActivity, isLoading, error };
}

type CreateLeadTaskData = {
  title: string;
  description?: string;
  dueDate: number;
  priority: Priority;
  assigneeId?: Id<"users">;
};

export function useCreateLeadTask() {
  const createTaskMutation = useMutation(api.leads.mutations.createTask);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createTask = useCallback(
    async (leadId: Id<"leads">, data: CreateLeadTaskData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createTaskMutation({ leadId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create task";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createTaskMutation, isAuthenticated]
  );

  return { createTask, isLoading, error };
}

export function useCompleteLeadTask() {
  const completeTaskMutation = useMutation(api.leads.mutations.completeTask);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const completeTask = useCallback(
    async (taskId: Id<"tasks">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await completeTaskMutation({ taskId });
      } finally {
        setIsLoading(false);
      }
    },
    [completeTaskMutation, isAuthenticated]
  );

  return { completeTask, isLoading };
}
