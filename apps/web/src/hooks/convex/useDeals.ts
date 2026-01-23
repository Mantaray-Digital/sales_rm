"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
import { useCallback, useState } from "react";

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
  const sessionId = useSessionId();
  return useQuery(
    api.deals.queries.list,
    sessionId ? { sessionId, ...params } : "skip"
  );
}

export function useDeal(id: Id<"deals"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.deals.queries.getById,
    sessionId && id ? { sessionId, id } : "skip"
  );
}

export function useDealsByStage() {
  const sessionId = useSessionId();
  return useQuery(
    api.deals.queries.pipeline,
    sessionId ? { sessionId } : "skip"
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
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createDeal = useCallback(
    async (data: CreateDealData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ sessionId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create deal";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, sessionId]
  );

  return { createDeal, isLoading, error };
}

type UpdateDealData = Partial<Omit<CreateDealData, "stageId">>;

export function useUpdateDeal() {
  const updateMutation = useMutation(api.deals.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateDeal = useCallback(
    async (id: Id<"deals">, data: UpdateDealData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ sessionId, id, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update deal";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, sessionId]
  );

  return { updateDeal, isLoading, error };
}

export function useDeleteDeal() {
  const deleteMutation = useMutation(api.deals.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteDeal = useCallback(
    async (id: Id<"deals">) => {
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

  return { deleteDeal, isLoading };
}

export function useMoveDealStage() {
  const updateMutation = useMutation(api.deals.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const moveDealStage = useCallback(
    async (id: Id<"deals">, stageId: Id<"dealStages">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await updateMutation({ sessionId, id, stageId });
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, sessionId]
  );

  return { moveDealStage, isLoading };
}

export function useCloseDeal() {
  const closeMutation = useMutation(api.deals.mutations.close);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const closeDeal = useCallback(
    async (id: Id<"deals">, status: "WON" | "LOST", reasonId?: Id<"dealReasons">, notes?: string) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await closeMutation({ sessionId, id, status, reasonId, notes });
      } finally {
        setIsLoading(false);
      }
    },
    [closeMutation, sessionId]
  );

  return { closeDeal, isLoading };
}

export function useReopenDeal() {
  const reopenMutation = useMutation(api.deals.mutations.reopen);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const reopenDeal = useCallback(
    async (id: Id<"deals">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await reopenMutation({ sessionId, id });
      } finally {
        setIsLoading(false);
      }
    },
    [reopenMutation, sessionId]
  );

  return { reopenDeal, isLoading };
}

export function useDealStages() {
  const sessionId = useSessionId();
  return useQuery(
    api.dealStages.queries.list,
    sessionId ? { sessionId } : "skip"
  );
}

export function useCreateDealStage() {
  const createMutation = useMutation(api.dealStages.mutations.create);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const createDealStage = useCallback(
    async (data: { name: string; probability: number; color: string; order: number }) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await createMutation({ sessionId, ...data });
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, sessionId]
  );

  return { createDealStage, isLoading };
}

export function useUpdateDealStage() {
  const updateMutation = useMutation(api.dealStages.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const updateDealStage = useCallback(
    async (id: Id<"dealStages">, data: { name?: string; probability?: number; color?: string }) => {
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

  return { updateDealStage, isLoading };
}

export function useDeleteDealStage() {
  const deleteMutation = useMutation(api.dealStages.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteDealStage = useCallback(
    async (id: Id<"dealStages">) => {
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

  return { deleteDealStage, isLoading };
}

export function useReorderDealStages() {
  const reorderMutation = useMutation(api.dealStages.mutations.reorder);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const reorderDealStages = useCallback(
    async (stages: { id: Id<"dealStages">; order: number }[]) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await reorderMutation({ sessionId, stages });
      } finally {
        setIsLoading(false);
      }
    },
    [reorderMutation, sessionId]
  );

  return { reorderDealStages, isLoading };
}
