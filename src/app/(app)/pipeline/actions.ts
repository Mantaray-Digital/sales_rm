'use server';

import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api-client';

export async function createDeal(data: {
  name: string;
  value: number;
  stageId: string;
  contactId: string;
  accountId: string;
  expectedCloseDate: string;
  probability?: number;
  priority?: string;
  temperature?: string;
  description?: string;
}) {
  try {
    await api.post('/deals', data);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Create deal error:', error);
    return { success: false, error: error.message || 'Failed to create deal' };
  }
}

export async function updateDeal(id: string, data: any) {
  try {
    await api.patch(`/deals/${id}`, data);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Update deal error:', error);
    return { success: false, error: error.message || 'Failed to update deal' };
  }
}

export async function deleteDeal(id: string) {
  try {
    await api.delete(`/deals/${id}`);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Delete deal error:', error);
    return { success: false, error: error.message || 'Failed to delete deal' };
  }
}

export async function moveDeal(id: string, stageId: string, probability?: number) {
  try {
    await api.patch(`/deals/${id}/move`, { stageId, probability });
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Move deal error:', error);
    return { success: false, error: error.message || 'Failed to move deal' };
  }
}

export async function closeDeal(
  id: string,
  data: {
    status: 'WON' | 'LOST';
    value?: number;
    reasonId?: string;
    notes?: string;
    closeDate?: string;
  }
) {
  try {
    await api.post(`/deals/${id}/close`, data);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Close deal error:', error);
    return { success: false, error: error.message || 'Failed to close deal' };
  }
}

export async function bulkDeleteDeals(ids: string[]) {
  try {
    // Delete deals one by one since we don't have a bulk endpoint
    await Promise.all(ids.map((id) => api.delete(`/deals/${id}`)));
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Bulk delete deals error:', error);
    return { success: false, error: error.message || 'Failed to delete deals' };
  }
}

// Stage management actions
export async function createStage(data: {
  name: string;
  probability: number;
  color: string;
}) {
  try {
    await api.post('/deal-stages', data);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Create stage error:', error);
    return { success: false, error: error.message || 'Failed to create stage' };
  }
}

export async function updateStage(
  id: string,
  data: { name?: string; probability?: number; color?: string; order?: number }
) {
  try {
    await api.patch(`/deal-stages/${id}`, data);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Update stage error:', error);
    return { success: false, error: error.message || 'Failed to update stage' };
  }
}

export async function deleteStage(id: string) {
  try {
    await api.delete(`/deal-stages/${id}`);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Delete stage error:', error);
    return { success: false, error: error.message || 'Failed to delete stage' };
  }
}

export async function reorderStages(stages: { id: string; order: number }[]) {
  try {
    await api.post('/deal-stages/reorder', { stages });
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Reorder stages error:', error);
    return { success: false, error: error.message || 'Failed to reorder stages' };
  }
}

export async function setDefaultStage(id: string) {
  try {
    await api.patch(`/deal-stages/${id}/default`, {});
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Set default stage error:', error);
    return { success: false, error: error.message || 'Failed to set default stage' };
  }
}

// Reasons management actions
export async function createWonReason(data: { name: string; category?: string }) {
  try {
    const result = await api.post<{ id: string; name: string; category?: string }>('/deals/won-reasons', data);
    revalidatePath('/pipeline');
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Create won reason error:', error);
    return { success: false, error: error.message || 'Failed to create won reason' };
  }
}

export async function updateWonReason(
  id: string,
  data: { name?: string; category?: string }
) {
  try {
    await api.patch(`/deals/won-reasons/${id}`, data);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Update won reason error:', error);
    return { success: false, error: error.message || 'Failed to update won reason' };
  }
}

export async function deleteWonReason(id: string) {
  try {
    await api.delete(`/deals/won-reasons/${id}`);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Delete won reason error:', error);
    return { success: false, error: error.message || 'Failed to delete won reason' };
  }
}

export async function createLostReason(data: { name: string; category?: string }) {
  try {
    const result = await api.post<{ id: string; name: string; category?: string }>('/deals/lost-reasons', data);
    revalidatePath('/pipeline');
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Create lost reason error:', error);
    return { success: false, error: error.message || 'Failed to create lost reason' };
  }
}

export async function updateLostReason(
  id: string,
  data: { name?: string; category?: string }
) {
  try {
    await api.patch(`/deals/lost-reasons/${id}`, data);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Update lost reason error:', error);
    return { success: false, error: error.message || 'Failed to update lost reason' };
  }
}

export async function deleteLostReason(id: string) {
  try {
    await api.delete(`/deals/lost-reasons/${id}`);
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Delete lost reason error:', error);
    return { success: false, error: error.message || 'Failed to delete lost reason' };
  }
}

export async function reopenDeal(id: string, stageId?: string) {
  try {
    await api.post(`/deals/${id}/reopen`, { stageId });
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    console.error('Reopen deal error:', error);
    return { success: false, error: error.message || 'Failed to reopen deal' };
  }
}

// Activities actions
export async function getActivitiesForDeal(dealId: string) {
  try {
    const response = await api.get<any[]>(`/activities/deal/${dealId}`);
    // API returns array directly, not wrapped in { data: ... }
    return { success: true, data: response };
  } catch (error: any) {
    console.error('Get activities error:', error);
    return { success: false, error: error.message || 'Failed to get activities' };
  }
}
