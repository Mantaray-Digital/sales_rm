import useSWR, { mutate } from 'swr';
import { api } from '@/lib/api';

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

// ============ MUTATION FUNCTIONS ============

export async function createActivity(data: {
  type: string;
  subject: string;
  description?: string;
  contactId?: string;
  accountId?: string;
  dealId?: string;
  occurredAt?: string;
  duration?: number;
  outcome?: string;
}) {
  try {
    const result = await api.post('/activities', data);
    // Invalidate activities cache
    await mutate((key: string) => typeof key === 'string' && key.startsWith('/activities'), undefined, { revalidate: true });
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Create activity error:', error);
    return { success: false, error: error.message };
  }
}

export async function updateActivity(id: string, data: any) {
  try {
    const result = await api.patch(`/activities/${id}`, data);
    await mutate((key: string) => typeof key === 'string' && key.startsWith('/activities'), undefined, { revalidate: true });
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Update activity error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteActivity(id: string) {
  try {
    await api.delete(`/activities/${id}`);
    await mutate((key: string) => typeof key === 'string' && key.startsWith('/activities'), undefined, { revalidate: true });
    return { success: true };
  } catch (error: any) {
    console.error('Delete activity error:', error);
    return { success: false, error: error.message };
  }
}
