"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

type ContactStatus = "LEAD" | "PROSPECT" | "CLIENT" | "INACTIVE";

type ContactListParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: ContactStatus;
  accountId?: Id<"accounts">;
  ownerId?: Id<"users">;
  tagId?: Id<"tags">;
};

export function useContacts(params?: ContactListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.contacts.queries.listLegacy,
    isAuthenticated ? { ...params } : "skip"
  );
}

export function useContact(id: Id<"contacts"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.contacts.queries.getById,
    isAuthenticated && id ? { id } : "skip"
  );
}

type CreateContactData = {
  name: string;
  email?: string;
  phone?: string;
  title?: string;
  status?: ContactStatus;
  accountId?: Id<"accounts">;
  leadSourceId?: Id<"leadSources">;
  notes?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
  isPrimary?: boolean;
  tagIds?: Id<"tags">[];
};

export function useCreateContact() {
  const createMutation = useMutation(api.contacts.mutations.create);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createContact = useCallback(
    async (data: CreateContactData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation({ ...data });
        analytics.contacts.created(result, data.status);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create contact";
        setError(message);
        analytics.contacts.createFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createContact, isLoading, error };
}

type UpdateContactData = Partial<CreateContactData>;

export function useUpdateContact() {
  const updateMutation = useMutation(api.contacts.mutations.update);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateContact = useCallback(
    async (id: Id<"contacts">, data: UpdateContactData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await updateMutation({ id, ...data });
        analytics.contacts.updated(id);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update contact";
        setError(message);
        analytics.contacts.updateFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateContact, isLoading, error };
}

export function useDeleteContact() {
  const deleteMutation = useMutation(api.contacts.mutations.remove);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteContact = useCallback(
    async (id: Id<"contacts">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await deleteMutation({ id });
        analytics.contacts.deleted(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteContact, isLoading };
}

export function useBulkDeleteContacts() {
  const bulkDeleteMutation = useMutation(api.contacts.mutations.bulkDelete);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const bulkDeleteContacts = useCallback(
    async (ids: Id<"contacts">[]) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await bulkDeleteMutation({ ids });
        analytics.contacts.bulkDeleted(ids.length);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [bulkDeleteMutation, isAuthenticated]
  );

  return { bulkDeleteContacts, isLoading };
}

export function useBulkUpdateContactTags() {
  const bulkUpdateMutation = useMutation(api.contacts.mutations.bulkUpdateTags);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const bulkUpdateContactTags = useCallback(
    async (ids: Id<"contacts">[], tagIds: Id<"tags">[]) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await bulkUpdateMutation({ ids, tagIds });
      } finally {
        setIsLoading(false);
      }
    },
    [bulkUpdateMutation, isAuthenticated]
  );

  return { bulkUpdateContactTags, isLoading };
}

export function useBulkUpdateContactOwner() {
  const bulkUpdateMutation = useMutation(api.contacts.mutations.bulkUpdateOwner);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const bulkUpdateContactOwner = useCallback(
    async (ids: Id<"contacts">[], ownerId: Id<"users">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await bulkUpdateMutation({ ids, ownerId });
      } finally {
        setIsLoading(false);
      }
    },
    [bulkUpdateMutation, isAuthenticated]
  );

  return { bulkUpdateContactOwner, isLoading };
}

export type CSVContactRow = {
  name: string;
  email?: string;
  phone?: string;
  title?: string;
  status?: string;
  notes?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
};

export type ImportResult = {
  total: number;
  success: number;
  failed: number;
  errors: Array<{ row: number; error: string; data: Record<string, unknown> }>;
};

export function useImportContacts() {
  const importMutation = useMutation(api.contacts.mutations.importFromCSV);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const importContacts = useCallback(
    async (rows: CSVContactRow[], skipDuplicateEmails?: boolean): Promise<ImportResult> => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await importMutation({ rows, skipDuplicateEmails });
        analytics.contacts.imported(result.total, result.success, result.failed);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to import contacts";
        setError(message);
        analytics.contacts.importFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [importMutation, isAuthenticated]
  );

  return { importContacts, isLoading, error };
}
