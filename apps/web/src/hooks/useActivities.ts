import useSWR from 'swr';

type LinkedTo = {
  type: 'deal' | 'contact' | 'account';
  id: string;
  name: string;
};

type Activity = {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'note';
  title: string;
  description: string;
  timestamp: string;
  duration?: number;
  outcome?: 'positive' | 'neutral' | 'negative';
  linkedTo: LinkedTo;
  contact: string;
  user: string;
};

type ActivitiesResponse = {
  data: Activity[];
  total: number;
  page: number;
  pageSize: number;
};

export function useActivities(params?: {
  page?: number;
  pageSize?: number;
  type?: string;
  contactId?: string;
  dealId?: string;
}) {
  // Build query string
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
  if (params?.type) queryParams.append('type', params.type);
  if (params?.contactId) queryParams.append('contactId', params.contactId);
  if (params?.dealId) queryParams.append('dealId', params.dealId);

  const queryString = queryParams.toString();
  const key = queryString ? `/activities?${queryString}` : '/activities';

  const { data, error, isLoading, mutate } = useSWR<ActivitiesResponse>(key, {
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
