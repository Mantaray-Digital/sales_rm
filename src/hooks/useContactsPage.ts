'use client';

import { useContacts } from "./convex/useContacts";
import { useAccounts } from "./convex/useAccounts";
import { useTags } from "./convex/useTags";

export function useContactsPage(params?: {
  search?: string;
  status?: string;
  tagId?: string;
  source?: string;
}) {
  const contactsResponse = useContacts({
    search: params?.search,
    status: params?.status as "LEAD" | "PROSPECT" | "CLIENT" | "INACTIVE" | undefined,
    tagId: params?.tagId as any,
  });
  
  const accountsResponse = useAccounts({
    tagId: params?.tagId as any,
  });
  
  const tags = useTags();

  const contacts = (contactsResponse?.data ?? []).map((contact) => ({
    ...contact,
    id: contact._id,
    tags: contact.tags || [],
    owner: contact.owner?.name || 'Unassigned',
  }));

  const accounts = (accountsResponse?.data ?? []).map((account) => ({
    ...account,
    id: account._id,
    tags: [],
    owner: account.owner?.name || 'Unassigned',
  }));

  const isLoading = contactsResponse === undefined || accountsResponse === undefined || tags === undefined;
  const error = null;

  const mutateContacts = () => {};
  const mutateAccounts = () => {};

  return {
    contacts,
    accounts,
    tags: tags ?? [],
    leadSources: [] as { id: string; name: string }[],
    isLoading,
    error,
    mutateContacts,
    mutateAccounts,
  };
}
