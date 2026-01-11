'use client';

import useSWR from 'swr';

export function useActivitiesPage() {
  const { data: activitiesData, error: activitiesError, isLoading: activitiesLoading, mutate: mutateActivities } =
    useSWR<{ data: any[] }>('/activities?limit=50', {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    });

  const { data: deletedActivitiesData, isLoading: deletedLoading } =
    useSWR<{ data: any[] }>('/activities?deleted=true&limit=50', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  const { data: pipelineData, isLoading: pipelineLoading } =
    useSWR<any[]>('/deals/pipeline', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  const { data: contactsData, isLoading: contactsLoading } =
    useSWR<{ data: any[] }>('/contacts', {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    });

  // Extract deals from pipeline response
  const pipelineArray = Array.isArray(pipelineData) ? pipelineData : [];
  const deals: { id: string; name: string }[] = [];
  pipelineArray.forEach((stageData: any) => {
    if (stageData.deals && Array.isArray(stageData.deals)) {
      stageData.deals.forEach((deal: any) => {
        deals.push({ id: deal.id, name: deal.name });
      });
    }
  });

  // Extract contacts
  const contactsArray = contactsData?.data || [];
  const contacts: { id: string; name: string }[] = contactsArray.map((c: any) => ({
    id: c.id,
    name: c.name,
  }));

  const activities = activitiesData?.data || [];
  const deletedActivities = deletedActivitiesData?.data || [];

  const isLoading = activitiesLoading || deletedLoading || pipelineLoading || contactsLoading;

  return {
    activities,
    deletedActivities,
    deals,
    contacts,
    isLoading,
    error: activitiesError,
    mutateActivities,
  };
}
