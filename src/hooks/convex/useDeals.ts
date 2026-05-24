"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

// `api.deals.*` and `api.dealStages.*` resolution through Convex's FilterApi
// triggers TS2589 against our 60-table schema. Use direct function references
// with explicit shapes, mirroring the workaround in useAuth.ts.

type DealStatus = "OPEN" | "WON" | "LOST";
type Temperature = "HOT" | "WARM" | "COLD";
type Priority = "HIGH" | "MEDIUM" | "LOW";

export interface DealDoc {
  _id: Id<"deals">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  name: string;
  value: number;
  stageId: Id<"dealStages">;
  status: DealStatus;
  ownerId: Id<"users">;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
  reasonId?: Id<"dealReasons">;
  temperature?: Temperature;
  priority?: Priority;
  probability?: number;
  expectedCloseDate?: number;
  actualCloseDate?: number;
  description?: string;
  notes?: string;
  closeNotes?: string;
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number;
}

interface RefByName<T extends "contacts" | "accounts" | "dealReasons" | "users"> {
  _id: Id<T>;
  name: string;
}

interface OwnerLite {
  _id: Id<"users">;
  name: string;
  avatarUrl?: string;
  email?: string;
}

interface StageLite {
  _id: Id<"dealStages">;
  name: string;
  color: string;
  probability?: number;
}

export interface DealListItem extends DealDoc {
  owner: OwnerLite | null;
  stage: StageLite | null;
  contact: (RefByName<"contacts"> & { email?: string }) | null;
  account: RefByName<"accounts"> | null;
}

interface DealListResult {
  data: DealListItem[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface DealDetail extends DealListItem {
  reason: (RefByName<"dealReasons"> & { type: "WON" | "LOST" }) | null;
  activities: unknown[];
  tasks: unknown[];
}

export interface PipelineStageData {
  _id: Id<"dealStages">;
  name: string;
  color: string;
  probability: number;
  order: number;
  deals: Array<{
    _id: Id<"deals">;
    name: string;
    value: number;
    expectedCloseDate?: number;
    temperature?: Temperature;
    owner: { _id: Id<"users">; name: string; avatarUrl?: string } | null;
    contact: { _id: Id<"contacts">; name: string } | null;
  }>;
  totalValue: number;
  weightedValue: number;
  count: number;
}

interface PipelineResult {
  stages: PipelineStageData[];
  totals: { deals: number; value: number; weightedValue: number };
}

export interface DealStageDoc {
  _id: Id<"dealStages">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  name: string;
  probability: number;
  color: string;
  order: number;
  isDefault?: boolean;
}

interface DealStageListResult {
  data: DealStageDoc[];
}

type DealListParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: DealStatus;
  stageId?: Id<"dealStages">;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
  ownerId?: Id<"users">;
  temperature?: Temperature;
} & Record<string, unknown>;

type CreateDealData = {
  name: string;
  value: number;
  stageId: Id<"dealStages">;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
  temperature?: Temperature;
  priority?: Priority;
  expectedCloseDate?: number;
  description?: string;
  notes?: string;
  currency?: string;
} & Record<string, unknown>;

type UpdateDealData = Partial<Omit<CreateDealData, "stageId">> & {
  stageId?: Id<"dealStages">;
};

const listRef = makeFunctionReference<"query", DealListParams, DealListResult>(
  "deals/queries:list"
);
const getByIdRef = makeFunctionReference<"query", { id: Id<"deals"> }, DealDetail>(
  "deals/queries:getById"
);
const pipelineRef = makeFunctionReference<"query", Record<string, never>, PipelineResult>(
  "deals/queries:pipeline"
);

const createRef = makeFunctionReference<"mutation", CreateDealData, Id<"deals">>(
  "deals/mutations:create"
);
const updateRef = makeFunctionReference<
  "mutation",
  UpdateDealData & { id: Id<"deals"> },
  Id<"deals">
>("deals/mutations:update");
const removeRef = makeFunctionReference<"mutation", { id: Id<"deals"> }, { success: boolean }>(
  "deals/mutations:remove"
);
const closeRef = makeFunctionReference<
  "mutation",
  {
    id: Id<"deals">;
    status: "WON" | "LOST";
    reasonId?: Id<"dealReasons">;
    notes?: string;
    value?: number;
    actualCloseDate?: number;
  },
  { success: boolean }
>("deals/mutations:close");
const reopenRef = makeFunctionReference<"mutation", { id: Id<"deals"> }, { success: boolean }>(
  "deals/mutations:reopen"
);

const stagesListRef = makeFunctionReference<
  "query",
  Record<string, never>,
  DealStageListResult
>("dealStages/queries:list");
const stageCreateRef = makeFunctionReference<
  "mutation",
  { name: string; probability: number; color: string; order: number } & Record<string, unknown>,
  Id<"dealStages">
>("dealStages/mutations:create");
const stageUpdateRef = makeFunctionReference<
  "mutation",
  { id: Id<"dealStages">; name?: string; probability?: number; color?: string } & Record<
    string,
    unknown
  >,
  Id<"dealStages">
>("dealStages/mutations:update");
const stageRemoveRef = makeFunctionReference<
  "mutation",
  { id: Id<"dealStages"> },
  { success: boolean }
>("dealStages/mutations:remove");
const stageReorderRef = makeFunctionReference<
  "mutation",
  { stages: { id: Id<"dealStages">; order: number }[] } & Record<string, unknown>,
  { success: boolean }
>("dealStages/mutations:reorder");

export function useDeals(params?: DealListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? { ...params } : "skip");
}

export function useDeal(id: Id<"deals"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function useDealsByStage() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(pipelineRef, isAuthenticated ? {} : "skip");
}

export function useCreateDeal() {
  const createMutation = useMutation(createRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createDeal = useCallback(
    async (data: CreateDealData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation(data);
        analytics.deals.created(result, data.value);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create deal";
        setError(message);
        analytics.deals.createFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createDeal, isLoading, error };
}

export function useUpdateDeal() {
  const updateMutation = useMutation(updateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateDeal = useCallback(
    async (id: Id<"deals">, data: UpdateDealData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await updateMutation({ id, ...data });
        analytics.deals.updated(id);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update deal";
        setError(message);
        analytics.deals.updateFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateDeal, isLoading, error };
}

export function useDeleteDeal() {
  const deleteMutation = useMutation(removeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteDeal = useCallback(
    async (id: Id<"deals">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await deleteMutation({ id });
        analytics.deals.deleted(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteDeal, isLoading };
}

export function useMoveDealStage() {
  const updateMutation = useMutation(updateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const moveDealStage = useCallback(
    async (
      id: Id<"deals">,
      stageId: Id<"dealStages">,
      fromStageName?: string,
      toStageName?: string
    ) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await updateMutation({ id, stageId });
        analytics.deals.stageMoved(id, fromStageName || "unknown", toStageName || "unknown");
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { moveDealStage, isLoading };
}

export function useCloseDeal() {
  const closeMutation = useMutation(closeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const closeDeal = useCallback(
    async (
      id: Id<"deals">,
      status: "WON" | "LOST",
      reasonId?: Id<"dealReasons">,
      notes?: string,
      value?: number,
      actualCloseDate?: number,
    ) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await closeMutation({ id, status, reasonId, notes, value, actualCloseDate });
        if (status === "WON") {
          analytics.deals.won(id, value ?? 0);
        } else {
          analytics.deals.lost(id, value ?? 0, notes);
        }
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [closeMutation, isAuthenticated]
  );

  return { closeDeal, isLoading };
}

export function useReopenDeal() {
  const reopenMutation = useMutation(reopenRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const reopenDeal = useCallback(
    async (id: Id<"deals">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await reopenMutation({ id });
        analytics.deals.reopened(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [reopenMutation, isAuthenticated]
  );

  return { reopenDeal, isLoading };
}

export function useDealStages() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(stagesListRef, isAuthenticated ? {} : "skip");
}

export function useCreateDealStage() {
  const createMutation = useMutation(stageCreateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const createDealStage = useCallback(
    async (data: { name: string; probability: number; color: string; order: number }) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await createMutation(data);
        analytics.pipeline.stageCreated(result);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createDealStage, isLoading };
}

export function useUpdateDealStage() {
  const updateMutation = useMutation(stageUpdateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateDealStage = useCallback(
    async (
      id: Id<"dealStages">,
      data: { name?: string; probability?: number; color?: string }
    ) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await updateMutation({ id, ...data });
        analytics.pipeline.stageUpdated(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateDealStage, isLoading };
}

export function useDeleteDealStage() {
  const deleteMutation = useMutation(stageRemoveRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteDealStage = useCallback(
    async (id: Id<"dealStages">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await deleteMutation({ id });
        analytics.pipeline.stageDeleted(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteDealStage, isLoading };
}

export function useReorderDealStages() {
  const reorderMutation = useMutation(stageReorderRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const reorderDealStages = useCallback(
    async (stages: { id: Id<"dealStages">; order: number }[]) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await reorderMutation({ stages });
        analytics.pipeline.stagesReordered();
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [reorderMutation, isAuthenticated]
  );

  return { reorderDealStages, isLoading };
}
