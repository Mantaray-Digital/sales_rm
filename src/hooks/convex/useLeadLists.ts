"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

export function useLeadLists() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leadLists.queries.list,
    isAuthenticated ? {} : "skip"
  );
}

export function useLeadList(id: Id<"leadLists"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leadLists.queries.getById,
    isAuthenticated && id ? { id } : "skip"
  );
}

export function useLeadListStages(listId?: Id<"leadLists"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leadLists.queries.getStagesForList,
    isAuthenticated ? { listId: listId ?? undefined } : "skip"
  );
}

export function useAllLeadsCount() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.leadLists.queries.getAllLeadsCount,
    isAuthenticated ? {} : "skip"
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
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createLeadList = useCallback(
    async (data: CreateLeadListData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create lead list";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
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
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateLeadList = useCallback(
    async (id: Id<"leadLists">, data: UpdateLeadListData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ id, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update lead list";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateLeadList, isLoading, error };
}

export function useDeleteLeadList() {
  const deleteMutation = useMutation(api.leadLists.mutations.remove);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteLeadList = useCallback(
    async (id: Id<"leadLists">) => {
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

  return { deleteLeadList, isLoading };
}

export function useSetDefaultLeadList() {
  const setDefaultMutation = useMutation(api.leadLists.mutations.setDefault);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const setDefaultLeadList = useCallback(
    async (id: Id<"leadLists">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await setDefaultMutation({ id });
      } finally {
        setIsLoading(false);
      }
    },
    [setDefaultMutation, isAuthenticated]
  );

  return { setDefaultLeadList, isLoading };
}

export function useReorderLeadLists() {
  const reorderMutation = useMutation(api.leadLists.mutations.reorder);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const reorderLeadLists = useCallback(
    async (listIds: Id<"leadLists">[]) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await reorderMutation({ listIds });
      } finally {
        setIsLoading(false);
      }
    },
    [reorderMutation, isAuthenticated]
  );

  return { reorderLeadLists, isLoading };
}

export function useLinkFormToList() {
  const linkMutation = useMutation(api.leadLists.mutations.linkForm);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const linkFormToList = useCallback(
    async (listId: Id<"leadLists">, formId: Id<"forms">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await linkMutation({ listId, formId });
      } finally {
        setIsLoading(false);
      }
    },
    [linkMutation, isAuthenticated]
  );

  return { linkFormToList, isLoading };
}

export function useUnlinkFormFromList() {
  const unlinkMutation = useMutation(api.leadLists.mutations.unlinkForm);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const unlinkFormFromList = useCallback(
    async (formId: Id<"forms">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await unlinkMutation({ formId });
      } finally {
        setIsLoading(false);
      }
    },
    [unlinkMutation, isAuthenticated]
  );

  return { unlinkFormFromList, isLoading };
}
