'use client';

import useSWR from 'swr';

export function useContactsPage(params?: {
  search?: string;
  status?: string;
  tagId?: string;
  source?: string;
}) {
  // Build query params for contacts
  const contactParams = new URLSearchParams();
  if (params?.search) contactParams.append('search', params.search);
  if (params?.status) contactParams.append('status', params.status);
  if (params?.tagId) contactParams.append('tagId', params.tagId);
  if (params?.source) contactParams.append('leadSourceId', params.source);

  const contactsKey = contactParams.toString()
    ? `/contacts?${contactParams.toString()}`
    : '/contacts';

  // Build query params for accounts
  const accountParams = new URLSearchParams();
  if (params?.tagId) accountParams.append('tagId', params.tagId);

  const accountsKey = accountParams.toString()
    ? `/accounts?${accountParams.toString()}`
    : '/accounts';

  // Fetch all data in parallel using SWR
  const { data: contactsData, error: contactsError, isLoading: contactsLoading, mutate: mutateContacts } =
    useSWR<{ data: any[] }>(contactsKey, {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    });

  const { data: accountsData, error: accountsError, isLoading: accountsLoading, mutate: mutateAccounts } =
    useSWR<{ data: any[] }>(accountsKey, {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    });

  const { data: tagsData, isLoading: tagsLoading } =
    useSWR<any[]>('/tags', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  const { data: leadSourcesData, isLoading: leadSourcesLoading } =
    useSWR<any[]>('/lead-sources', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  // Transform data
  const contacts = (contactsData?.data || []).map((contact: any) => ({
    ...contact,
    tags: (contact.tags || []).map((t: any) => t.tag),
    owner: contact.owner?.name || 'Unassigned',
  }));

  const accounts = (accountsData?.data || []).map((account: any) => ({
    ...account,
    tags: (account.tags || []).map((t: any) => t.tag),
    owner: account.owner?.name || 'Unassigned',
  }));

  const tags = Array.isArray(tagsData) ? tagsData : [];
  const leadSources = Array.isArray(leadSourcesData) ? leadSourcesData : [];

  const isLoading = contactsLoading || accountsLoading || tagsLoading || leadSourcesLoading;
  const error = contactsError || accountsError;

  return {
    contacts,
    accounts,
    tags,
    leadSources,
    isLoading,
    error,
    mutateContacts,
    mutateAccounts,
  };
}
