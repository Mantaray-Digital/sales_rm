'use client';

import useSWR, { mutate } from 'swr';
import { api } from '@/lib/api';

// Types
interface Reason {
  id: string;
  name: string;
  category?: string;
}

// Cache keys for easy invalidation
const CACHE_KEYS = {
  pipeline: '/deals/pipeline',
  stages: '/deal-stages',
  wonReasons: '/deals/won-reasons',
  lostReasons: '/deals/lost-reasons',
  closedDeals: '/deals?closed=true&limit=100',
  tags: '/tags',
  contacts: '/contacts?limit=100',
  accounts: '/accounts?limit=100',
};

// ============ DATA HOOKS ============

export function usePipelineData() {
  const { data: pipelineData, error: pipelineError, isLoading: pipelineLoading } =
    useSWR<any[]>(CACHE_KEYS.pipeline);

  const { data: stagesData, error: stagesError, isLoading: stagesLoading } =
    useSWR<any[] | { data: any[] }>(CACHE_KEYS.stages);

  const { data: tagsData, isLoading: tagsLoading } =
    useSWR<any[]>(CACHE_KEYS.tags);

  const { data: contactsData, isLoading: contactsLoading } =
    useSWR<{ data: any[] }>(CACHE_KEYS.contacts);

  const { data: accountsData, isLoading: accountsLoading } =
    useSWR<{ data: any[] }>(CACHE_KEYS.accounts);

  const { data: wonReasonsData, isLoading: wonReasonsLoading } =
    useSWR<any[]>(CACHE_KEYS.wonReasons);

  const { data: lostReasonsData, isLoading: lostReasonsLoading } =
    useSWR<any[]>(CACHE_KEYS.lostReasons);

  const { data: closedDealsData, isLoading: closedDealsLoading } =
    useSWR<{ data: any[] }>(CACHE_KEYS.closedDeals);

  // Debug logging for stages
  if (process.env.NODE_ENV === 'development' || typeof window !== 'undefined') {
    console.log('[usePipeline] stagesData:', stagesData, 'stagesError:', stagesError, 'stagesLoading:', stagesLoading);
  }

  // Transform data - handle both array and { data: [...] } formats
  const stages = Array.isArray(stagesData)
    ? stagesData
    : (stagesData && 'data' in stagesData && Array.isArray(stagesData.data))
      ? stagesData.data
      : [];
  // Handle both array and { data: [...] } formats for all data sources
  const extractArray = (data: any): any[] => {
    if (Array.isArray(data)) return data;
    if (data && 'data' in data && Array.isArray(data.data)) return data.data;
    return [];
  };

  const tags = extractArray(tagsData);
  const contacts = extractArray(contactsData);
  const accounts = extractArray(accountsData);
  const wonReasons = extractArray(wonReasonsData);
  const lostReasons = extractArray(lostReasonsData);
  const closedDealsRaw = closedDealsData?.data || [];

  // Transform pipeline data
  const dealStages = stages.map((stage: any) => ({
    id: stage.id,
    name: stage.name,
    probability: stage.probability,
    order: stage.order,
    color: stage.color || '#6366f1',
    isDefault: stage.isDefault || false,
  }));

  // Flatten deals from pipeline response
  const pipelineArray = Array.isArray(pipelineData) ? pipelineData : [];
  const allDeals: any[] = [];
  let totalValue = 0;
  let weightedValue = 0;

  pipelineArray.forEach((stageData: any) => {
    if (stageData.deals && Array.isArray(stageData.deals)) {
      stageData.deals.forEach((deal: any) => {
        allDeals.push({
          id: deal.id,
          title: deal.name,
          value: Number(deal.value) || 0,
          status: 'OPEN',
          stageId: deal.stageId,
          probability: deal.probability || 0,
          weightedValue: Number(deal.weightedValue) || 0,
          contactId: deal.contactId,
          contactName: deal.contact?.name || 'Unknown Contact',
          accountId: deal.accountId,
          accountName: deal.account?.name || 'Unknown Account',
          owner: deal.owner?.name || 'Unassigned',
          tags: [],
          expectedCloseDate: deal.expectedCloseDate,
          nextActivity: null,
          lastContactedAt: deal.lastActivityAt || deal.createdAt,
          createdAt: deal.createdAt,
        });
      });
      // Calculate totals from deals if totalValue/weightedValue not provided
      if (stageData.totalValue !== undefined) {
        totalValue += stageData.totalValue || 0;
        weightedValue += stageData.weightedValue || 0;
      } else {
        // Calculate from individual deals
        const stageTotal = stageData.deals.reduce((sum: number, deal: any) => sum + (Number(deal.value) || 0), 0);
        const stageWeighted = stageData.deals.reduce((sum: number, deal: any) => sum + (Number(deal.weightedValue) || 0), 0);
        totalValue += stageTotal;
        weightedValue += stageWeighted;
      }
    }
  });

  // Transform closed deals
  const closedDeals = closedDealsRaw.map((deal: any) => ({
    id: deal.id,
    title: deal.name,
    value: Number(deal.value) || 0,
    status: deal.status,
    stageId: deal.stageId,
    probability: deal.probability || 0,
    weightedValue: Number(deal.weightedValue) || 0,
    contactId: deal.contactId,
    contactName: deal.contact?.name || 'Unknown Contact',
    accountId: deal.accountId,
    accountName: deal.account?.name || 'Unknown Account',
    owner: deal.owner?.name || 'Unassigned',
    actualCloseDate: deal.actualCloseDate,
    wonReason: deal.wonReason?.name || null,
    lostReason: deal.lostReason?.name || null,
    createdAt: deal.createdAt,
  }));

  // Calculate metrics
  const wonDealsCount = closedDeals.filter((d: any) => d.status === 'WON').length;
  const lostDealsCount = closedDeals.filter((d: any) => d.status === 'LOST').length;
  const totalClosed = wonDealsCount + lostDealsCount;
  const winRate = totalClosed > 0 ? Math.round((wonDealsCount / totalClosed) * 100) : 0;

  const pipelineMetrics = {
    totalValue,
    weightedValue,
    dealCount: allDeals.length,
    activeDeals: allDeals.length,
    wonDeals: wonDealsCount,
    lostDeals: lostDealsCount,
    winRate,
  };

  // Only show loading on initial load (when we have no data yet)
  // This prevents full page flash on revalidation
  const hasData = pipelineData || stagesData || contactsData || accountsData;
  const isInitialLoading = !hasData && (pipelineLoading || stagesLoading || contactsLoading || accountsLoading);
  const isLoading = isInitialLoading;

  // Combine all errors - prioritize showing the first one found
  const error = pipelineError || stagesError || null;

  // Log stage error if present (helpful for debugging)
  if (stagesError) {
    console.error('[usePipeline] Stages fetch error:', stagesError);
  }

  return {
    dealStages,
    deals: allDeals,
    closedDeals,
    contacts: contacts.map((c: any) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      company: c.account?.name || '',
    })),
    accounts: accounts.map((a: any) => ({
      id: a.id,
      name: a.name,
      industry: a.industry || '',
    })),
    tags: tags.map((t: any) => ({
      id: t.id,
      name: t.name,
      color: t.color,
    })),
    wonReasons: wonReasons.map((r: any) => ({
      id: r.id,
      name: r.name,
      category: r.category || undefined,
    })),
    lostReasons: lostReasons.map((r: any) => ({
      id: r.id,
      name: r.name,
      category: r.category || undefined,
    })),
    pipelineMetrics,
    isLoading,
    error,
    stagesError, // Also expose stages error specifically for debugging
  };
}

// ============ MUTATION FUNCTIONS ============

// Helper to refresh pipeline data
async function refreshPipeline() {
  await Promise.all([
    mutate(CACHE_KEYS.pipeline),
    mutate(CACHE_KEYS.stages),
    mutate(CACHE_KEYS.closedDeals),
  ]);
}

// Helper to refresh reasons
async function refreshReasons() {
  await Promise.all([
    mutate(CACHE_KEYS.wonReasons),
    mutate(CACHE_KEYS.lostReasons),
  ]);
}

// ---- Deal mutations ----

export async function createDeal(data: {
  name: string;
  value?: number;
  stageId: string;
  contactId?: string;
  accountId?: string;
  expectedCloseDate?: string;
  probability?: number;
  notes?: string;
}) {
  try {
    const result = await api.post('/deals', data);
    await refreshPipeline();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Create deal error:', error);
    return { success: false, error: error.message };
  }
}

export async function updateDeal(id: string, data: any) {
  try {
    const result = await api.patch(`/deals/${id}`, data);
    await refreshPipeline();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Update deal error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteDeal(id: string) {
  try {
    await api.delete(`/deals/${id}`);
    await refreshPipeline();
    return { success: true };
  } catch (error: any) {
    console.error('Delete deal error:', error);
    return { success: false, error: error.message };
  }
}

export async function moveDeal(id: string, stageId: string, position?: number) {
  try {
    const result = await api.patch(`/deals/${id}/move`, { stageId, position });
    await refreshPipeline();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Move deal error:', error);
    return { success: false, error: error.message };
  }
}

export async function closeDeal(
  id: string,
  data: {
    status: 'WON' | 'LOST';
    reasonId?: string;
    notes?: string;
  }
) {
  try {
    const result = await api.post(`/deals/${id}/close`, data);
    await refreshPipeline();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Close deal error:', error);
    return { success: false, error: error.message };
  }
}

export async function reopenDeal(id: string, stageId: string) {
  try {
    const result = await api.post(`/deals/${id}/reopen`, { stageId });
    await refreshPipeline();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Reopen deal error:', error);
    return { success: false, error: error.message };
  }
}

export async function bulkDeleteDeals(ids: string[]) {
  try {
    await Promise.all(ids.map((id) => api.delete(`/deals/${id}`)));
    await refreshPipeline();
    return { success: true };
  } catch (error: any) {
    console.error('Bulk delete deals error:', error);
    return { success: false, error: error.message };
  }
}

// ---- Stage mutations ----

export async function createStage(data: {
  name: string;
  probability: number;
  color: string;
}) {
  try {
    const result = await api.post('/deal-stages', data);
    await mutate(CACHE_KEYS.stages);
    await mutate(CACHE_KEYS.pipeline);
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Create stage error:', error);
    return { success: false, error: error.message };
  }
}

export async function updateStage(
  id: string,
  data: { name?: string; probability?: number; color?: string; order?: number }
) {
  try {
    const result = await api.patch(`/deal-stages/${id}`, data);
    await mutate(CACHE_KEYS.stages);
    await mutate(CACHE_KEYS.pipeline);
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Update stage error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteStage(id: string) {
  try {
    await api.delete(`/deal-stages/${id}`);
    await mutate(CACHE_KEYS.stages);
    await mutate(CACHE_KEYS.pipeline);
    return { success: true };
  } catch (error: any) {
    console.error('Delete stage error:', error);
    return { success: false, error: error.message };
  }
}

export async function reorderStages(stages: { id: string; order: number }[]) {
  try {
    const result = await api.post('/deal-stages/reorder', { stages });
    await mutate(CACHE_KEYS.stages);
    await mutate(CACHE_KEYS.pipeline);
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Reorder stages error:', error);
    return { success: false, error: error.message };
  }
}

export async function setDefaultStage(id: string) {
  try {
    const result = await api.patch(`/deal-stages/${id}/default`, {});
    await mutate(CACHE_KEYS.stages);
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Set default stage error:', error);
    return { success: false, error: error.message };
  }
}

// ---- Reason mutations ----

export async function createWonReason(data: { name: string; category?: string }): Promise<{ success: boolean; data?: Reason; error?: string }> {
  try {
    const result = await api.post<Reason>('/deals/won-reasons', data);
    await refreshReasons();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Create won reason error:', error);
    return { success: false, error: error.message };
  }
}

export async function updateWonReason(id: string, data: { name?: string; category?: string }) {
  try {
    const result = await api.patch(`/deals/won-reasons/${id}`, data);
    await refreshReasons();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Update won reason error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteWonReason(id: string) {
  try {
    await api.delete(`/deals/won-reasons/${id}`);
    await refreshReasons();
    return { success: true };
  } catch (error: any) {
    console.error('Delete won reason error:', error);
    return { success: false, error: error.message };
  }
}

export async function createLostReason(data: { name: string; category?: string }): Promise<{ success: boolean; data?: Reason; error?: string }> {
  try {
    const result = await api.post<Reason>('/deals/lost-reasons', data);
    await refreshReasons();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Create lost reason error:', error);
    return { success: false, error: error.message };
  }
}

export async function updateLostReason(id: string, data: { name?: string; category?: string }) {
  try {
    const result = await api.patch(`/deals/lost-reasons/${id}`, data);
    await refreshReasons();
    return { success: true, data: result };
  } catch (error: any) {
    console.error('Update lost reason error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteLostReason(id: string) {
  try {
    await api.delete(`/deals/lost-reasons/${id}`);
    await refreshReasons();
    return { success: true };
  } catch (error: any) {
    console.error('Delete lost reason error:', error);
    return { success: false, error: error.message };
  }
}

// ---- Activity fetching ----

export async function getActivitiesForDeal(dealId: string) {
  try {
    const response = await api.get<{ data: any[] } | any[]>(`/activities/deal/${dealId}`);
    const data = Array.isArray(response) ? response : response.data;
    return { success: true, data };
  } catch (error: any) {
    console.error('Get activities error:', error);
    return { success: false, error: error.message };
  }
}
