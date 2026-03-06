"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

type DealStatus = "OPEN" | "WON" | "LOST";
type Temperature = "HOT" | "WARM" | "COLD";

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
};

export function useDeals(params?: DealListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.deals.queries.list,
    isAuthenticated ? { ...params } : "skip"
  );
}

export function useDeal(id: Id<"deals"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.deals.queries.getById,
    isAuthenticated && id ? { id } : "skip"
  );
}

export function useDealsByStage() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.deals.queries.pipeline,
    isAuthenticated ? {} : "skip"
  );
}

type CreateDealData = {
  name: string;
  value: number;
  stageId: Id<"dealStages">;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
  temperature?: Temperature;
  expectedCloseDate?: number;
  notes?: string;
};

export function useCreateDeal() {
  const createMutation = useMutation(api.deals.mutations.create);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createDeal = useCallback(
    async (data: CreateDealData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation({ ...data });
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

type UpdateDealData = Partial<Omit<CreateDealData, "stageId">>;

export function useUpdateDeal() {
  const updateMutation = useMutation(api.deals.mutations.update);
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
  const deleteMutation = useMutation(api.deals.mutations.remove);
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
  const updateMutation = useMutation(api.deals.mutations.update);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const moveDealStage = useCallback(
    async (id: Id<"deals">, stageId: Id<"dealStages">, fromStageName?: string, toStageName?: string) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await updateMutation({ id, stageId });
        analytics.deals.stageMoved(id, fromStageName || 'unknown', toStageName || 'unknown');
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
  const closeMutation = useMutation(api.deals.mutations.close);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const closeDeal = useCallback(
    async (id: Id<"deals">, status: "WON" | "LOST", reasonId?: Id<"dealReasons">, notes?: string) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await closeMutation({ id, status, reasonId, notes });
        if (status === "WON") {
          analytics.deals.won(id, 0);
        } else {
          analytics.deals.lost(id, 0, notes);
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
  const reopenMutation = useMutation(api.deals.mutations.reopen);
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
  return useQuery(
    api.dealStages.queries.list,
    isAuthenticated ? {} : "skip"
  );
}

export function useCreateDealStage() {
  const createMutation = useMutation(api.dealStages.mutations.create);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const createDealStage = useCallback(
    async (data: { name: string; probability: number; color: string; order: number }) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await createMutation({ ...data });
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
  const updateMutation = useMutation(api.dealStages.mutations.update);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateDealStage = useCallback(
    async (id: Id<"dealStages">, data: { name?: string; probability?: number; color?: string }) => {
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
  const deleteMutation = useMutation(api.dealStages.mutations.remove);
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
  const reorderMutation = useMutation(api.dealStages.mutations.reorder);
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
