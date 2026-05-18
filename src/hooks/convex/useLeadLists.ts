"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

// `api.leadLists.*` resolution through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.

interface CustomFieldDef {
  key: string;
  label: string;
  type: string;
  required: boolean;
  options?: string[];
}

export interface LeadListDoc {
  _id: Id<"leadLists">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  name: string;
  description?: string;
  color: string;
  icon?: string;
  isDefault: boolean;
  defaultOwnerId?: Id<"users">;
  defaultTeamId?: Id<"teams">;
  useCustomStages: boolean;
  customScoringRules?: unknown;
  customFields?: CustomFieldDef[];
  order: number;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface LeadListWithCounts extends LeadListDoc {
  _count: { leads: number; forms: number };
}

export interface LeadStageForList {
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

export interface LeadListDetail extends LeadListDoc {
  stages: LeadStageForList[];
  linkedForms: Array<{ _id: Id<"forms">; name: string; slug: string }>;
  defaultOwner: { _id: Id<"users">; name: string } | null;
  defaultTeam: { _id: Id<"teams">; name: string } | null;
}

type CreateLeadListData = {
  name: string;
  description?: string;
  color: string;
  icon?: string;
  defaultOwnerId?: Id<"users">;
  defaultTeamId?: Id<"teams">;
  useCustomStages?: boolean;
} & Record<string, unknown>;

type UpdateLeadListData = {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  defaultOwnerId?: Id<"users">;
  defaultTeamId?: Id<"teams">;
  useCustomStages?: boolean;
  customScoringRules?: unknown;
  customFields?: CustomFieldDef[];
} & Record<string, unknown>;

const listRef = makeFunctionReference<
  "query",
  Record<string, never>,
  LeadListWithCounts[]
>("leadLists/queries:list");
const getByIdRef = makeFunctionReference<
  "query",
  { id: Id<"leadLists"> },
  LeadListDetail
>("leadLists/queries:getById");
const getStagesForListRef = makeFunctionReference<
  "query",
  { listId?: Id<"leadLists"> } & Record<string, unknown>,
  LeadStageForList[]
>("leadLists/queries:getStagesForList");
const getAllLeadsCountRef = makeFunctionReference<
  "query",
  Record<string, never>,
  number
>("leadLists/queries:getAllLeadsCount");

const createRef = makeFunctionReference<
  "mutation",
  CreateLeadListData,
  Id<"leadLists">
>("leadLists/mutations:create");
const updateRef = makeFunctionReference<
  "mutation",
  UpdateLeadListData & { id: Id<"leadLists"> },
  Id<"leadLists">
>("leadLists/mutations:update");
const removeRef = makeFunctionReference<
  "mutation",
  { id: Id<"leadLists"> },
  { success: boolean }
>("leadLists/mutations:remove");
const setDefaultRef = makeFunctionReference<
  "mutation",
  { id: Id<"leadLists"> },
  { success: boolean }
>("leadLists/mutations:setDefault");
const reorderRef = makeFunctionReference<
  "mutation",
  { listIds: Id<"leadLists">[] } & Record<string, unknown>,
  { success: boolean }
>("leadLists/mutations:reorder");
const linkFormRef = makeFunctionReference<
  "mutation",
  { listId: Id<"leadLists">; formId: Id<"forms"> },
  { success: boolean }
>("leadLists/mutations:linkForm");
const unlinkFormRef = makeFunctionReference<
  "mutation",
  { formId: Id<"forms"> },
  { success: boolean }
>("leadLists/mutations:unlinkForm");

export function useLeadLists() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? {} : "skip");
}

export function useLeadList(id: Id<"leadLists"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function useLeadListStages(listId?: Id<"leadLists"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    getStagesForListRef,
    isAuthenticated ? { listId: listId ?? undefined } : "skip"
  );
}

export function useAllLeadsCount() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getAllLeadsCountRef, isAuthenticated ? {} : "skip");
}

export function useCreateLeadList() {
  const createMutation = useMutation(createRef);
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

export function useUpdateLeadList() {
  const updateMutation = useMutation(updateRef);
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
  const deleteMutation = useMutation(removeRef);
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
  const setDefaultMutation = useMutation(setDefaultRef);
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
  const reorderMutation = useMutation(reorderRef);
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
  const linkMutation = useMutation(linkFormRef);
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
  const unlinkMutation = useMutation(unlinkFormRef);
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
