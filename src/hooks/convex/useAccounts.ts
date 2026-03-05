"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

type AccountListParams = {
  page?: number;
  limit?: number;
  search?: string;
  industry?: string;
  healthScore?: "HEALTHY" | "AT_RISK" | "CRITICAL";
  ownerId?: Id<"users">;
  tagId?: Id<"tags">;
};

export function useAccounts(params?: AccountListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.accounts.queries.list,
    isAuthenticated ? { ...params } : "skip"
  );
}

export function useAccount(id: Id<"accounts"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.accounts.queries.getById,
    isAuthenticated && id ? { id } : "skip"
  );
}

type CreateAccountData = {
  name: string;
  website?: string;
  industry?: string;
  employeeCount?: number;
  annualRevenue?: number;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  notes?: string;
  linkedinUrl?: string;
  tagIds?: Id<"tags">[];
};

export function useCreateAccount() {
  const createMutation = useMutation(api.accounts.mutations.create);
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

type UpdateAccountData = Partial<CreateAccountData>;

export function useUpdateAccount() {
  const updateMutation = useMutation(api.accounts.mutations.update);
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
  const deleteMutation = useMutation(api.accounts.mutations.remove);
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
