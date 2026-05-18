"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

// `api.leads.*` and `api.leadStages.*` resolution through Convex's FilterApi
// triggers TS2589 against our 60-table schema. Use direct function references
// with explicit shapes, mirroring the workaround in useAuth.ts.

type LeadStatus = "ACTIVE" | "CONVERTED" | "LOST";
type Temperature = "HOT" | "WARM" | "COLD";
type Priority = "HIGH" | "MEDIUM" | "LOW";
type LostReason =
  | "NOT_SUITABLE"
  | "BAD_TIMING"
  | "COMPETITOR"
  | "BUDGET"
  | "NO_RESPONSE"
  | "NOT_INTERESTED"
  | "DUPLICATE"
  | "INVALID_CONTACT"
  | "OTHER";

type ActivityType =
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
  | "TASK_CREATED";

type CallOutcome =
  | "CONNECTED"
  | "VOICEMAIL"
  | "NO_ANSWER"
  | "BUSY"
  | "WRONG_NUMBER"
  | "CALLBACK_REQUESTED";

type Outcome = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

export interface LeadDoc {
  _id: Id<"leads">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  stageId: Id<"leadStages">;
  listId?: Id<"leadLists">;
  formId?: Id<"forms">;
  ownerId?: Id<"users">;
  leadSourceId?: Id<"leadSources">;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  website?: string;
  score: number;
  temperature: Temperature;
  priority: Priority;
  status: LeadStatus;
  notes?: string;
  customFields?: unknown;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  ipAddress?: string;
  userAgent?: string;
  referrer?: string;
  convertedAt?: number;
  convertedToContactId?: Id<"contacts">;
  convertedToDealId?: Id<"deals">;
  lostReason?: LostReason;
  lostReasonOther?: string;
  lostAt?: number;
  snoozeUntil?: number;
  snoozeReason?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

interface OwnerLite {
  _id: Id<"users">;
  name: string;
  avatarUrl?: string;
  email?: string;
}

interface StageLite {
  _id: Id<"leadStages">;
  name: string;
  color: string;
  order: number;
  isConvertible: boolean;
}

interface TagLite {
  _id: Id<"tags">;
  name: string;
  color: string;
}

export interface LeadListItem extends LeadDoc {
  owner: OwnerLite | null;
  stage: StageLite | null;
  leadSource: { _id: Id<"leadSources">; name: string } | null;
  tags: (TagLite | null)[];
  _count: { activities: number; tasks: number };
}

interface LeadListResult {
  data: LeadListItem[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface LeadDetail extends LeadDoc {
  owner: OwnerLite | null;
  stage: unknown;
  leadSource: { _id: Id<"leadSources">; name: string } | null;
  form: { _id: Id<"forms">; name: string } | null;
  tags: unknown[];
  activities: unknown[];
  tasks: unknown[];
}

interface PipelineStageData {
  _id: Id<"leadStages">;
  name: string;
  color: string;
  order: number;
  isConvertible: boolean;
  leads: Array<{
    _id: Id<"leads">;
    firstName?: string;
    lastName?: string;
    email?: string;
    company?: string;
    score: number;
    temperature: Temperature;
    priority: Priority;
    createdAt: number;
    owner: OwnerLite | null;
    tags: (TagLite | null)[];
  }>;
  count: number;
}

interface PipelineResult {
  data: PipelineStageData[];
}

interface LeadStatsResult {
  totalLeads: number;
  byStatus: Record<string, number>;
  byStage: Array<{ stageId: string; count: number }>;
  byTemperature: Record<string, number>;
  avgScore: number;
}

export interface LeadStageDoc {
  _id: Id<"leadStages">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  listId?: Id<"leadLists">;
  name: string;
  description?: string;
  color: string;
  order: number;
  isDefault: boolean;
  isConvertible: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface LeadStageWithCounts extends LeadStageDoc {
  _count: { leads: number };
}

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
} & Record<string, unknown>;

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
} & Record<string, unknown>;

type UpdateLeadData = Partial<Omit<CreateLeadData, "stageId">> & {
  stageId?: Id<"leadStages">;
};

type ConvertToContactData = {
  accountId?: Id<"accounts">;
  createNewAccount?: boolean;
  accountName?: string;
};

type ConvertToDealData = {
  accountId?: Id<"accounts">;
  createNewAccount?: boolean;
  accountName?: string;
  dealName: string;
  dealValue?: number;
  dealStageId: Id<"dealStages">;
  expectedCloseDate?: number;
};

type LogActivityData = {
  type: ActivityType;
  subject: string;
  description?: string;
  callOutcome?: CallOutcome;
  outcome?: Outcome;
  duration?: number;
  occurredAt?: number;
};

type CreateLeadTaskData = {
  title: string;
  description?: string;
  dueDate: number;
  priority: Priority;
  assigneeId?: Id<"users">;
};

const listRef = makeFunctionReference<"query", LeadListParams, LeadListResult>(
  "leads/queries:list"
);
const getByIdRef = makeFunctionReference<"query", { id: Id<"leads"> }, LeadDetail>(
  "leads/queries:getById"
);
const pipelineRef = makeFunctionReference<"query", Record<string, never>, PipelineResult>(
  "leads/queries:pipeline"
);
const statsRef = makeFunctionReference<"query", Record<string, never>, LeadStatsResult>(
  "leads/queries:stats"
);

const createRef = makeFunctionReference<"mutation", CreateLeadData, Id<"leads">>(
  "leads/mutations:create"
);
const updateRef = makeFunctionReference<
  "mutation",
  UpdateLeadData & { id: Id<"leads"> },
  Id<"leads">
>("leads/mutations:update");
const removeRef = makeFunctionReference<
  "mutation",
  { id: Id<"leads"> },
  { success: boolean }
>("leads/mutations:remove");
const moveStageRef = makeFunctionReference<
  "mutation",
  { id: Id<"leads">; stageId: Id<"leadStages"> },
  { success: boolean }
>("leads/mutations:moveStage");
const updateScoreRef = makeFunctionReference<
  "mutation",
  { id: Id<"leads">; score: number },
  { success: boolean }
>("leads/mutations:updateScore");
const updateOwnerRef = makeFunctionReference<
  "mutation",
  { id: Id<"leads">; ownerId: Id<"users"> },
  { success: boolean }
>("leads/mutations:updateOwner");

const convertToContactRef = makeFunctionReference<
  "mutation",
  { id: Id<"leads"> } & ConvertToContactData & Record<string, unknown>,
  { leadId: Id<"leads">; contactId: Id<"contacts">; accountId?: Id<"accounts"> }
>("leads/mutations:convertToContact");
const convertToDealRef = makeFunctionReference<
  "mutation",
  { id: Id<"leads"> } & ConvertToDealData & Record<string, unknown>,
  {
    leadId: Id<"leads">;
    contactId: Id<"contacts">;
    dealId: Id<"deals">;
    accountId?: Id<"accounts">;
  }
>("leads/mutations:convertToDeal");

const bulkMoveStageRef = makeFunctionReference<
  "mutation",
  { leadIds: Id<"leads">[]; stageId: Id<"leadStages"> } & Record<string, unknown>,
  { updated: number; message: string }
>("leads/mutations:bulkMoveStage");
const bulkUpdateOwnerRef = makeFunctionReference<
  "mutation",
  { leadIds: Id<"leads">[]; ownerId: Id<"users"> } & Record<string, unknown>,
  { updated: number; message: string }
>("leads/mutations:bulkUpdateOwner");
const bulkDeleteRef = makeFunctionReference<
  "mutation",
  { leadIds: Id<"leads">[] } & Record<string, unknown>,
  { deleted: number; message: string }
>("leads/mutations:bulkDelete");

const markAsLostRef = makeFunctionReference<
  "mutation",
  { id: Id<"leads">; reason: LostReason; reasonOther?: string },
  { success: boolean }
>("leads/mutations:markAsLost");
const snoozeLeadRef = makeFunctionReference<
  "mutation",
  {
    id: Id<"leads">;
    snoozeUntil: number;
    reason?: string;
    createTask?: boolean;
  },
  { success: boolean }
>("leads/mutations:snoozeLead");

const logActivityRef = makeFunctionReference<
  "mutation",
  { leadId: Id<"leads"> } & LogActivityData & Record<string, unknown>,
  { activityId: Id<"activities"> }
>("leads/mutations:logActivity");
const createTaskRef = makeFunctionReference<
  "mutation",
  { leadId: Id<"leads"> } & CreateLeadTaskData & Record<string, unknown>,
  { taskId: Id<"tasks"> }
>("leads/mutations:createTask");
const completeTaskRef = makeFunctionReference<
  "mutation",
  { taskId: Id<"tasks"> },
  { success: boolean }
>("leads/mutations:completeTask");

// Lead stages
const stagesListRef = makeFunctionReference<
  "query",
  Record<string, never>,
  LeadStageWithCounts[]
>("leadStages/queries:list");
const stagesGetByIdRef = makeFunctionReference<
  "query",
  { id: Id<"leadStages"> },
  LeadStageWithCounts
>("leadStages/queries:getById");
const stagesCreateRef = makeFunctionReference<
  "mutation",
  {
    name: string;
    description?: string;
    color: string;
    isConvertible?: boolean;
  } & Record<string, unknown>,
  Id<"leadStages">
>("leadStages/mutations:create");
const stagesUpdateRef = makeFunctionReference<
  "mutation",
  {
    id: Id<"leadStages">;
    name?: string;
    description?: string;
    color?: string;
    isConvertible?: boolean;
  } & Record<string, unknown>,
  Id<"leadStages">
>("leadStages/mutations:update");
const stagesRemoveRef = makeFunctionReference<
  "mutation",
  { id: Id<"leadStages"> },
  { success: boolean }
>("leadStages/mutations:remove");
const stagesReorderRef = makeFunctionReference<
  "mutation",
  { stageIds: Id<"leadStages">[] } & Record<string, unknown>,
  { success: boolean }
>("leadStages/mutations:reorder");

export function useLeads(params?: LeadListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? { ...params } : "skip");
}

export function useLead(id: Id<"leads"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function useLeadPipeline() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(pipelineRef, isAuthenticated ? {} : "skip");
}

export function useLeadStats() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(statsRef, isAuthenticated ? {} : "skip");
}

export function useCreateLead() {
  const createMutation = useMutation(createRef);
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

export function useUpdateLead() {
  const updateMutation = useMutation(updateRef);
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
  const deleteMutation = useMutation(removeRef);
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
  const moveMutation = useMutation(moveStageRef);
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
  const updateScoreMutation = useMutation(updateScoreRef);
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
  const updateOwnerMutation = useMutation(updateOwnerRef);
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

export function useConvertLeadToContact() {
  const convertMutation = useMutation(convertToContactRef);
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
        analytics.leads.converted(id, "contact");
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

export function useConvertLeadToDeal() {
  const convertMutation = useMutation(convertToDealRef);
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
        analytics.leads.converted(id, "deal");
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
  const bulkMoveMutation = useMutation(bulkMoveStageRef);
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
  const bulkUpdateMutation = useMutation(bulkUpdateOwnerRef);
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
  const bulkDeleteMutation = useMutation(bulkDeleteRef);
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
  return useQuery(stagesListRef, isAuthenticated ? {} : "skip");
}

export function useLeadStage(id: Id<"leadStages"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(stagesGetByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function useCreateLeadStage() {
  const createMutation = useMutation(stagesCreateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const createLeadStage = useCallback(
    async (data: {
      name: string;
      description?: string;
      color: string;
      isConvertible?: boolean;
    }) => {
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
  const updateMutation = useMutation(stagesUpdateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateLeadStage = useCallback(
    async (
      id: Id<"leadStages">,
      data: { name?: string; description?: string; color?: string; isConvertible?: boolean }
    ) => {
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
  const deleteMutation = useMutation(stagesRemoveRef);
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
  const reorderMutation = useMutation(stagesReorderRef);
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

export function useMarkLeadAsLost() {
  const markAsLostMutation = useMutation(markAsLostRef);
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
  const snoozeMutation = useMutation(snoozeLeadRef);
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

export function useLogLeadActivity() {
  const logActivityMutation = useMutation(logActivityRef);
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

export function useCreateLeadTask() {
  const createTaskMutation = useMutation(createTaskRef);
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
  const completeTaskMutation = useMutation(completeTaskRef);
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
