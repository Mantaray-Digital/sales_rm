"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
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
  const sessionId = useSessionId();
  return useQuery(
    api.contacts.queries.listLegacy,
    sessionId ? { sessionId, ...params } : "skip"
  );
}

export function useContact(id: Id<"contacts"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.contacts.queries.getById,
    sessionId && id ? { sessionId, id } : "skip"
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
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createContact = useCallback(
    async (data: CreateContactData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation({ sessionId, ...data });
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
    [createMutation, sessionId]
  );

  return { createContact, isLoading, error };
}

type UpdateContactData = Partial<CreateContactData>;

export function useUpdateContact() {
  const updateMutation = useMutation(api.contacts.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateContact = useCallback(
    async (id: Id<"contacts">, data: UpdateContactData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await updateMutation({ sessionId, id, ...data });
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
    [updateMutation, sessionId]
  );

  return { updateContact, isLoading, error };
}

export function useDeleteContact() {
  const deleteMutation = useMutation(api.contacts.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteContact = useCallback(
    async (id: Id<"contacts">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await deleteMutation({ sessionId, id });
        analytics.contacts.deleted(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, sessionId]
  );

  return { deleteContact, isLoading };
}

export function useBulkDeleteContacts() {
  const bulkDeleteMutation = useMutation(api.contacts.mutations.bulkDelete);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const bulkDeleteContacts = useCallback(
    async (ids: Id<"contacts">[]) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await bulkDeleteMutation({ sessionId, ids });
        analytics.contacts.bulkDeleted(ids.length);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [bulkDeleteMutation, sessionId]
  );

  return { bulkDeleteContacts, isLoading };
}

export function useBulkUpdateContactTags() {
  const bulkUpdateMutation = useMutation(api.contacts.mutations.bulkUpdateTags);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const bulkUpdateContactTags = useCallback(
    async (ids: Id<"contacts">[], tagIds: Id<"tags">[]) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await bulkUpdateMutation({ sessionId, ids, tagIds });
      } finally {
        setIsLoading(false);
      }
    },
    [bulkUpdateMutation, sessionId]
  );

  return { bulkUpdateContactTags, isLoading };
}

export function useBulkUpdateContactOwner() {
  const bulkUpdateMutation = useMutation(api.contacts.mutations.bulkUpdateOwner);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const bulkUpdateContactOwner = useCallback(
    async (ids: Id<"contacts">[], ownerId: Id<"users">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await bulkUpdateMutation({ sessionId, ids, ownerId });
      } finally {
        setIsLoading(false);
      }
    },
    [bulkUpdateMutation, sessionId]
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
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const importContacts = useCallback(
    async (rows: CSVContactRow[], skipDuplicateEmails?: boolean): Promise<ImportResult> => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await importMutation({ sessionId, rows, skipDuplicateEmails });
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
    [importMutation, sessionId]
  );

  return { importContacts, isLoading, error };
}
