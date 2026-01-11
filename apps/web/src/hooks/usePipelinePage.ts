'use client';

import useSWR from 'swr';

export function usePipelinePage() {
  // Fetch all required data in parallel
  const { data: pipelineData, error: pipelineError, isLoading: pipelineLoading, mutate: mutatePipeline } =
    useSWR<any[]>('/deals/pipeline', {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    });

  const { data: stagesData, isLoading: stagesLoading, mutate: mutateStages } =
    useSWR<any[]>('/deal-stages', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  const { data: tagsData, isLoading: tagsLoading } =
    useSWR<any[]>('/tags', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  const { data: contactsData, isLoading: contactsLoading } =
    useSWR<{ data: any[] }>('/contacts?limit=100', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  const { data: accountsData, isLoading: accountsLoading } =
    useSWR<{ data: any[] }>('/accounts?limit=100', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  const { data: wonReasonsData, isLoading: wonReasonsLoading } =
    useSWR<any[]>('/deals/won-reasons', {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    });

  const { data: lostReasonsData, isLoading: lostReasonsLoading } =
    useSWR<any[]>('/deals/lost-reasons', {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    });

  const { data: closedDealsData, isLoading: closedDealsLoading } =
    useSWR<{ data: any[] }>('/deals?status=WON,LOST&limit=100', {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    });

  // Transform data
  const stages = Array.isArray(stagesData) ? stagesData : [];
  const tags = Array.isArray(tagsData) ? tagsData : [];
  const contacts = contactsData?.data || [];
  const accounts = accountsData?.data || [];
  const wonReasons = Array.isArray(wonReasonsData) ? wonReasonsData : [];
  const lostReasons = Array.isArray(lostReasonsData) ? lostReasonsData : [];
  const closedDealsRaw = closedDealsData?.data || [];

  // Transform pipeline data to component format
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
      totalValue += stageData.totalValue || 0;
      weightedValue += stageData.weightedValue || 0;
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

  const isLoading = pipelineLoading || stagesLoading || tagsLoading ||
    contactsLoading || accountsLoading || wonReasonsLoading ||
    lostReasonsLoading || closedDealsLoading;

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
    error: pipelineError,
    mutatePipeline,
    mutateStages,
  };
}
