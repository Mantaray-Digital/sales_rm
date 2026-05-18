'use client';

import { useDealStages, useDeals } from "./convex/useDeals";
import { useContacts } from "./convex/useContacts";
import { useAccounts } from "./convex/useAccounts";
import { useTags } from "./convex/useTags";

export function usePipelineData() {
  const deals = useDeals();
  const stagesResponse = useDealStages();
  const contactsResponse = useContacts({ limit: 100 });
  const accountsResponse = useAccounts({ limit: 100 });
  const tags = useTags();

  const isLoading = 
    deals === undefined || 
    stagesResponse === undefined || 
    contactsResponse === undefined || 
    accountsResponse === undefined;

  type StageData = { _id: string; name: string; probability: number; order: number; color: string; isDefault?: boolean };
  const stages: StageData[] = (stagesResponse && 'data' in stagesResponse) ? stagesResponse.data : [];
  const contacts = contactsResponse?.data ?? [];
  const accounts = accountsResponse?.data ?? [];

  const dealStages = stages.map((stage) => ({
    id: stage._id,
    name: stage.name,
    probability: stage.probability,
    order: stage.order,
    color: stage.color || '#6366f1',
    isDefault: stage.isDefault || false,
  }));

  const allDeals = (deals?.data ?? []).filter(d => d.status === 'OPEN').map((deal) => ({
    id: deal._id,
    title: deal.name,
    value: deal.value || 0,
    status: deal.status,
    stageId: deal.stageId,
    probability: deal.probability || 0,
    weightedValue: (deal.value || 0) * ((deal.probability || 0) / 100),
    contactId: deal.contactId || undefined,
    contactName: deal.contact?.name || 'Unknown Contact',
    accountId: deal.accountId || undefined,
    accountName: deal.account?.name || 'Unknown Account',
    owner: deal.owner?.name || 'Unassigned',
    tags: [],
    expectedCloseDate: deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toISOString() : undefined,
    nextActivity: null,
    lastContactedAt: deal.updatedAt ? new Date(deal.updatedAt).toISOString() : new Date(deal.createdAt).toISOString(),
    createdAt: new Date(deal.createdAt).toISOString(),
  }));

  const closedDeals = (deals?.data ?? []).filter(d => d.status === 'WON' || d.status === 'LOST').map((deal) => ({
    id: deal._id,
    title: deal.name,
    value: deal.value || 0,
    status: deal.status,
    stageId: deal.stageId,
    probability: deal.probability || 0,
    weightedValue: (deal.value || 0) * ((deal.probability || 0) / 100),
    contactId: deal.contactId || undefined,
    contactName: deal.contact?.name || 'Unknown Contact',
    accountId: deal.accountId || undefined,
    accountName: deal.account?.name || 'Unknown Account',
    owner: deal.owner?.name || 'Unassigned',
    actualCloseDate: deal.actualCloseDate ? new Date(deal.actualCloseDate).toISOString() : undefined,
    wonReason: null,
    lostReason: null,
    createdAt: new Date(deal.createdAt).toISOString(),
  }));

  const totalValue = allDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedValue = allDeals.reduce((sum, d) => sum + d.weightedValue, 0);
  const wonDealsCount = closedDeals.filter(d => d.status === 'WON').length;
  const lostDealsCount = closedDeals.filter(d => d.status === 'LOST').length;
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

  return {
    dealStages,
    deals: allDeals,
    closedDeals,
    contacts: contacts.map((c) => ({
      id: c._id,
      name: c.name,
      email: c.email || '',
      company: c.account?.name || '',
    })),
    accounts: accounts.map((a) => ({
      id: a._id,
      name: a.name,
      industry: a.industry || '',
    })),
    tags: (tags ?? []).map((t) => ({
      id: t._id,
      name: t.name,
      color: t.color,
    })),
    wonReasons: [] as { id: string; name: string; category?: string }[],
    lostReasons: [] as { id: string; name: string; category?: string }[],
    pipelineMetrics,
    isLoading,
    error: null,
    stagesError: null,
  };
}

export {
  useDeals,
  useDeal,
  useCreateDeal,
  useUpdateDeal,
  useDeleteDeal,
  useMoveDealStage,
  useCloseDeal,
  useReopenDeal,
  useDealStages,
  useCreateDealStage,
  useUpdateDealStage,
  useDeleteDealStage,
  useReorderDealStages,
} from './convex/useDeals';
