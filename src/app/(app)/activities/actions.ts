'use server';

import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api-client';

export interface Activity {
  id: string;
  type:
    | 'CALL'
    | 'EMAIL'
    | 'MEETING'
    | 'NOTE'
    | 'STAGE_CHANGE'
    | 'VALUE_CHANGE'
    | 'DEAL_WON'
    | 'DEAL_LOST'
    | 'DEAL_CREATED'
    | 'STATUS_CHANGE'
    | 'DEAL_REOPENED'
    | 'LEAD_CREATED'
    | 'LEAD_SNOOZED'
    | 'LEAD_LOST'
    | 'LEAD_CONVERTED_TO_CONTACT'
    | 'LEAD_CONVERTED_TO_DEAL'
    | 'TASK_CREATED';
  subject: string;
  description: string;
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  duration?: number;
  occurredAt: string;
  editedAt?: string;
  deletedAt?: string;
  user: { id: string; name: string; avatarUrl?: string };
  deal?: { id: string; name: string };
  contact?: { id: string; name: string };
  account?: { id: string; name: string };
}

export async function getActivities(params?: {
  type?: string;
  dealId?: string;
  includeSystem?: boolean;
  includeDeleted?: boolean;
  limit?: number;
  offset?: number;
}) {
  try {
    const queryParams: Record<string, string> = {};
    if (params?.type) queryParams.type = params.type;
    if (params?.dealId) queryParams.dealId = params.dealId;
    if (params?.includeSystem !== undefined)
      queryParams.includeSystem = String(params.includeSystem);
    if (params?.includeDeleted !== undefined)
      queryParams.includeDeleted = String(params.includeDeleted);
    if (params?.limit) queryParams.limit = String(params.limit);
    if (params?.offset) queryParams.offset = String(params.offset);

    const result = await api.get<{ data: Activity[]; total: number }>(
      '/activities',
      queryParams
    );
    return { success: true, data: result.data, total: result.total };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to fetch activities' };
  }
}

export async function getDeletedActivities(params?: {
  limit?: number;
  offset?: number;
}) {
  return getActivities({
    ...params,
    includeDeleted: true,
  });
}

export async function getActivitiesForDeal(dealId: string) {
  try {
    const result = await api.get<Activity[]>(`/activities/deal/${dealId}`);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to fetch activities' };
  }
}

export async function createActivity(data: {
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
  subject: string;
  description?: string;
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  duration?: number;
  occurredAt?: string;
  dealId?: string;
  contactId?: string;
  accountId?: string;
}) {
  try {
    const result = await api.post<Activity>('/activities', data);
    revalidatePath('/activities');
    revalidatePath('/pipeline');
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create activity' };
  }
}

export async function updateActivity(
  id: string,
  data: {
    subject?: string;
    description?: string;
    outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    duration?: number;
    occurredAt?: string;
  }
) {
  try {
    const result = await api.patch<Activity>(`/activities/${id}`, data);
    revalidatePath('/activities');
    revalidatePath('/pipeline');
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update activity' };
  }
}

export async function deleteActivity(id: string) {
  try {
    await api.delete(`/activities/${id}`);
    revalidatePath('/activities');
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete activity' };
  }
}
