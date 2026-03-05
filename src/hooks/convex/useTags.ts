"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

export function useTags() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.tags.queries.list,
    isAuthenticated ? {} : "skip"
  );
}

type CreateTagData = {
  name: string;
  color: string;
  entityType?: "CONTACT" | "ACCOUNT" | "DEAL" | "LEAD";
};

export function useCreateTag() {
  const createMutation = useMutation(api.tags.mutations.create);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createTag = useCallback(
    async (data: CreateTagData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create tag";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createTag, isLoading, error };
}

export function useUpdateTag() {
  const updateMutation = useMutation(api.tags.mutations.update);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateTag = useCallback(
    async (id: Id<"tags">, data: { name?: string; color?: string }) => {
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

  return { updateTag, isLoading };
}

export function useDeleteTag() {
  const deleteMutation = useMutation(api.tags.mutations.remove);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteTag = useCallback(
    async (id: Id<"tags">) => {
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

  return { deleteTag, isLoading };
}
