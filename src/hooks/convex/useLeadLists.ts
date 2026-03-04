"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
import { useCallback, useState } from "react";

export function useLeadLists() {
  const sessionId = useSessionId();
  return useQuery(
    api.leadLists.queries.list,
    sessionId ? { sessionId } : "skip"
  );
}

export function useLeadList(id: Id<"leadLists"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.leadLists.queries.getById,
    sessionId && id ? { sessionId, id } : "skip"
  );
}

export function useLeadListStages(listId?: Id<"leadLists"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.leadLists.queries.getStagesForList,
    sessionId ? { sessionId, listId: listId ?? undefined } : "skip"
  );
}

export function useAllLeadsCount() {
  const sessionId = useSessionId();
  return useQuery(
    api.leadLists.queries.getAllLeadsCount,
    sessionId ? { sessionId } : "skip"
  );
}

type CreateLeadListData = {
  name: string;
  description?: string;
  color: string;
  icon?: string;
  defaultOwnerId?: Id<"users">;
  defaultTeamId?: Id<"teams">;
  useCustomStages?: boolean;
};

export function useCreateLeadList() {
  const createMutation = useMutation(api.leadLists.mutations.create);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createLeadList = useCallback(
    async (data: CreateLeadListData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ sessionId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create lead list";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, sessionId]
  );

  return { createLeadList, isLoading, error };
}

type UpdateLeadListData = {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  defaultOwnerId?: Id<"users">;
  defaultTeamId?: Id<"teams">;
  useCustomStages?: boolean;
  customScoringRules?: unknown;
  customFields?: Array<{
    key: string;
    label: string;
    type: string;
    required: boolean;
    options?: string[];
  }>;
};

export function useUpdateLeadList() {
  const updateMutation = useMutation(api.leadLists.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateLeadList = useCallback(
    async (id: Id<"leadLists">, data: UpdateLeadListData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ sessionId, id, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update lead list";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, sessionId]
  );

  return { updateLeadList, isLoading, error };
}

export function useDeleteLeadList() {
  const deleteMutation = useMutation(api.leadLists.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteLeadList = useCallback(
    async (id: Id<"leadLists">) => {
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

  return { deleteLeadList, isLoading };
}

export function useSetDefaultLeadList() {
  const setDefaultMutation = useMutation(api.leadLists.mutations.setDefault);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const setDefaultLeadList = useCallback(
    async (id: Id<"leadLists">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await setDefaultMutation({ sessionId, id });
      } finally {
        setIsLoading(false);
      }
    },
    [setDefaultMutation, sessionId]
  );

  return { setDefaultLeadList, isLoading };
}

export function useReorderLeadLists() {
  const reorderMutation = useMutation(api.leadLists.mutations.reorder);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const reorderLeadLists = useCallback(
    async (listIds: Id<"leadLists">[]) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await reorderMutation({ sessionId, listIds });
      } finally {
        setIsLoading(false);
      }
    },
    [reorderMutation, sessionId]
  );

  return { reorderLeadLists, isLoading };
}

export function useLinkFormToList() {
  const linkMutation = useMutation(api.leadLists.mutations.linkForm);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const linkFormToList = useCallback(
    async (listId: Id<"leadLists">, formId: Id<"forms">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await linkMutation({ sessionId, listId, formId });
      } finally {
        setIsLoading(false);
      }
    },
    [linkMutation, sessionId]
  );

  return { linkFormToList, isLoading };
}

export function useUnlinkFormFromList() {
  const unlinkMutation = useMutation(api.leadLists.mutations.unlinkForm);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const unlinkFormFromList = useCallback(
    async (formId: Id<"forms">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await unlinkMutation({ sessionId, formId });
      } finally {
        setIsLoading(false);
      }
    },
    [unlinkMutation, sessionId]
  );

  return { unlinkFormFromList, isLoading };
}
