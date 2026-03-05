"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
import { useCallback, useState } from "react";

export function useTags() {
  const sessionId = useSessionId();
  return useQuery(
    api.tags.queries.list,
    sessionId ? { sessionId } : "skip"
  );
}

type CreateTagData = {
  name: string;
  color: string;
  entityType?: "CONTACT" | "ACCOUNT" | "DEAL" | "LEAD";
};

export function useCreateTag() {
  const createMutation = useMutation(api.tags.mutations.create);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createTag = useCallback(
    async (data: CreateTagData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ sessionId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create tag";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, sessionId]
  );

  return { createTag, isLoading, error };
}

export function useUpdateTag() {
  const updateMutation = useMutation(api.tags.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const updateTag = useCallback(
    async (id: Id<"tags">, data: { name?: string; color?: string }) => {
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

  return { updateTag, isLoading };
}

export function useDeleteTag() {
  const deleteMutation = useMutation(api.tags.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteTag = useCallback(
    async (id: Id<"tags">) => {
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

  return { deleteTag, isLoading };
}
