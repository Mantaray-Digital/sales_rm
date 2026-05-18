"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

// `api.tags.*` resolution through Convex's FilterApi triggers TS2589 against
// our 60-table schema. Use direct function references with explicit shapes,
// mirroring the workaround in useAuth.ts.

export interface TagDoc {
  _id: Id<"tags">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  name: string;
  color: string;
  createdAt: number;
}

type CreateTagData = {
  name: string;
  color: string;
  entityType?: "CONTACT" | "ACCOUNT" | "DEAL" | "LEAD";
} & Record<string, unknown>;

type UpdateTagData = { name?: string; color?: string } & Record<string, unknown>;

const listRef = makeFunctionReference<"query", Record<string, never>, TagDoc[]>(
  "tags/queries:list"
);
const createRef = makeFunctionReference<"mutation", CreateTagData, Id<"tags">>(
  "tags/mutations:create"
);
const updateRef = makeFunctionReference<
  "mutation",
  UpdateTagData & { id: Id<"tags"> },
  Id<"tags">
>("tags/mutations:update");
const removeRef = makeFunctionReference<"mutation", { id: Id<"tags"> }, { success: boolean }>(
  "tags/mutations:remove"
);

export function useTags() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? {} : "skip");
}

export function useCreateTag() {
  const createMutation = useMutation(createRef);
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
  const updateMutation = useMutation(updateRef);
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
  const deleteMutation = useMutation(removeRef);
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
