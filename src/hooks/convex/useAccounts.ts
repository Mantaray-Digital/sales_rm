"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

// `api.accounts.*` resolution through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.

export interface AccountDoc {
  _id: Id<"accounts">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  ownerId: Id<"users">;
  name: string;
  industry?: string;
  website?: string;
  phone?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
  addressCountry?: string;
  employeeCount?: number;
  annualRevenue?: number;
  healthScore?: number;
  healthScoreUpdatedAt?: number;
  notes?: string;
  createdBy?: Id<"users">;
  updatedBy?: Id<"users">;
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

export interface AccountListItem extends AccountDoc {
  owner: OwnerLite | null;
  _count: { contacts: number; deals: number };
}

interface AccountListResult {
  data: AccountListItem[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

interface ContactLite {
  _id: Id<"contacts">;
  name: string;
  email?: string;
  phone?: string;
  title?: string;
}

interface AccountDealLite {
  _id: Id<"deals">;
  name: string;
  value: number;
  status: "OPEN" | "WON" | "LOST";
  stage: { _id: Id<"dealStages">; name: string } | null;
}

export interface AccountDetail extends AccountDoc {
  owner: OwnerLite | null;
  contacts: ContactLite[];
  deals: AccountDealLite[];
}

type AccountListParams = {
  page?: number;
  limit?: number;
  search?: string;
  industry?: string;
  healthScore?: "HEALTHY" | "AT_RISK" | "CRITICAL";
  ownerId?: Id<"users">;
  tagId?: Id<"tags">;
} & Record<string, unknown>;

type CreateAccountData = {
  name: string;
  website?: string;
  industry?: string;
  employeeCount?: number;
  annualRevenue?: number;
  phone?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
  addressCountry?: string;
  notes?: string;
  tagIds?: Id<"tags">[];
} & Record<string, unknown>;

type UpdateAccountData = Partial<CreateAccountData>;

const listRef = makeFunctionReference<"query", AccountListParams, AccountListResult>(
  "accounts/queries:list"
);
const getByIdRef = makeFunctionReference<"query", { id: Id<"accounts"> }, AccountDetail>(
  "accounts/queries:getById"
);

const createRef = makeFunctionReference<"mutation", CreateAccountData, Id<"accounts">>(
  "accounts/mutations:create"
);
const updateRef = makeFunctionReference<
  "mutation",
  UpdateAccountData & { id: Id<"accounts"> },
  Id<"accounts">
>("accounts/mutations:update");
const removeRef = makeFunctionReference<
  "mutation",
  { id: Id<"accounts"> },
  { success: boolean }
>("accounts/mutations:remove");

export function useAccounts(params?: AccountListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? { ...params } : "skip");
}

export function useAccount(id: Id<"accounts"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function useCreateAccount() {
  const createMutation = useMutation(createRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createAccount = useCallback(
    async (data: CreateAccountData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation({ ...data });
        analytics.accounts.created(result, data.industry);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create account";
        setError(message);
        analytics.accounts.createFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createAccount, isLoading, error };
}

export function useUpdateAccount() {
  const updateMutation = useMutation(updateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateAccount = useCallback(
    async (id: Id<"accounts">, data: UpdateAccountData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await updateMutation({ id, ...data });
        analytics.accounts.updated(id);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update account";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateAccount, isLoading, error };
}

export function useDeleteAccount() {
  const deleteMutation = useMutation(removeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteAccount = useCallback(
    async (id: Id<"accounts">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await deleteMutation({ id });
        analytics.accounts.deleted(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteAccount, isLoading };
}
