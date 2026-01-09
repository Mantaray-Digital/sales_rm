import useSWR from 'swr';

type Contact = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  status: string;
  tags: string[];
  owner: string;
  createdAt: string;
  updatedAt: string;
};

type ContactsResponse = {
  data: Contact[];
  total: number;
  page: number;
  pageSize: number;
};

export function useContacts(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  tags?: string[];
  ownerId?: string;
}) {
  // Build query string
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
  if (params?.search) queryParams.append('search', params.search);
  if (params?.tags) params.tags.forEach(tag => queryParams.append('tags', tag));
  if (params?.ownerId) queryParams.append('ownerId', params.ownerId);

  const queryString = queryParams.toString();
  const key = queryString ? `/contacts?${queryString}` : '/contacts';

  const { data, error, isLoading, mutate } = useSWR<ContactsResponse>(key, {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    dedupingInterval: 2000,
    // Cache for 60 seconds, then revalidate
    refreshInterval: 60000,
  });

  return {
    data,
    isLoading,
    error,
    mutate,
  };
}
