"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
import { useCallback, useState } from "react";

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
  const sessionId = useSessionId();
  return useQuery(
    api.accounts.queries.list,
    sessionId ? { sessionId, ...params } : "skip"
  );
}

export function useAccount(id: Id<"accounts"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.accounts.queries.getById,
    sessionId && id ? { sessionId, id } : "skip"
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
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createAccount = useCallback(
    async (data: CreateAccountData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ sessionId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create account";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, sessionId]
  );

  return { createAccount, isLoading, error };
}

type UpdateAccountData = Partial<CreateAccountData>;

export function useUpdateAccount() {
  const updateMutation = useMutation(api.accounts.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateAccount = useCallback(
    async (id: Id<"accounts">, data: UpdateAccountData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ sessionId, id, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update account";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, sessionId]
  );

  return { updateAccount, isLoading, error };
}

export function useDeleteAccount() {
  const deleteMutation = useMutation(api.accounts.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteAccount = useCallback(
    async (id: Id<"accounts">) => {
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

  return { deleteAccount, isLoading };
}
