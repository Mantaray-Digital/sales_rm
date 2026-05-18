"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

// `api.contacts.*` resolution through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.

type ContactStatus = "LEAD" | "PROSPECT" | "CLIENT" | "INACTIVE";

export interface ContactDoc {
  _id: Id<"contacts">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  ownerId: Id<"users">;
  accountId?: Id<"accounts">;
  leadSourceId?: Id<"leadSources">;
  name: string;
  email?: string;
  phone?: string;
  title?: string;
  status?: ContactStatus;
  notes?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
  isPrimary?: boolean;
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number;
}

interface OwnerLite {
  _id: Id<"users">;
  name: string;
  avatarUrl?: string;
  email?: string;
}

interface AccountLite {
  _id: Id<"accounts">;
  name: string;
}

interface TagLite {
  _id: Id<"tags">;
  name: string;
  color: string;
}

export interface ContactListItem extends ContactDoc {
  id: Id<"contacts">;
  owner: OwnerLite | null;
  account: AccountLite | null;
  tags: TagLite[];
}

interface ContactListResult {
  data: ContactListItem[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface ContactDetail extends ContactListItem {
  leadSource: { _id: Id<"leadSources">; name: string } | null;
  deals?: Array<{
    _id: Id<"deals">;
    name: string;
    value: number;
    status: "OPEN" | "WON" | "LOST";
    stage: { _id: Id<"dealStages">; name: string } | null;
  }>;
}

type ContactListParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: ContactStatus;
  accountId?: Id<"accounts">;
  ownerId?: Id<"users">;
  tagId?: Id<"tags">;
} & Record<string, unknown>;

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
} & Record<string, unknown>;

type UpdateContactData = Partial<CreateContactData>;

const listLegacyRef = makeFunctionReference<"query", ContactListParams, ContactListResult>(
  "contacts/queries:listLegacy"
);
const getByIdRef = makeFunctionReference<"query", { id: Id<"contacts"> }, ContactDetail>(
  "contacts/queries:getById"
);

const createRef = makeFunctionReference<"mutation", CreateContactData, Id<"contacts">>(
  "contacts/mutations:create"
);
const updateRef = makeFunctionReference<
  "mutation",
  UpdateContactData & { id: Id<"contacts"> },
  Id<"contacts">
>("contacts/mutations:update");
const removeRef = makeFunctionReference<
  "mutation",
  { id: Id<"contacts"> },
  { success: boolean }
>("contacts/mutations:remove");
const bulkDeleteRef = makeFunctionReference<
  "mutation",
  { ids: Id<"contacts">[] } & Record<string, unknown>,
  { success: boolean; count: number }
>("contacts/mutations:bulkDelete");
const bulkUpdateTagsRef = makeFunctionReference<
  "mutation",
  { ids: Id<"contacts">[]; tagIds: Id<"tags">[] } & Record<string, unknown>,
  { success: boolean }
>("contacts/mutations:bulkUpdateTags");
const bulkUpdateOwnerRef = makeFunctionReference<
  "mutation",
  { ids: Id<"contacts">[]; ownerId: Id<"users"> } & Record<string, unknown>,
  { success: boolean }
>("contacts/mutations:bulkUpdateOwner");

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

const importFromCsvRef = makeFunctionReference<
  "mutation",
  { rows: CSVContactRow[]; skipDuplicateEmails?: boolean } & Record<string, unknown>,
  ImportResult
>("contacts/mutations:importFromCSV");

export function useContacts(params?: ContactListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listLegacyRef, isAuthenticated ? { ...params } : "skip");
}

export function useContact(id: Id<"contacts"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function useCreateContact() {
  const createMutation = useMutation(createRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createContact = useCallback(
    async (data: CreateContactData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation(data);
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

export function useUpdateContact() {
  const updateMutation = useMutation(updateRef);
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
  const deleteMutation = useMutation(removeRef);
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
  const bulkDeleteMutation = useMutation(bulkDeleteRef);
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
  const bulkUpdateMutation = useMutation(bulkUpdateTagsRef);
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
  const bulkUpdateMutation = useMutation(bulkUpdateOwnerRef);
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

export function useImportContacts() {
  const importMutation = useMutation(importFromCsvRef);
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
