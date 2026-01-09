import useSWR from 'swr';

type DealStage = {
  id: string;
  name: string;
  probability: number;
  order: number;
};

type Deal = {
  id: string;
  title: string;
  value: number;
  stage: string;
  probability: number;
  temperature: 'hot' | 'warm' | 'cold';
  priority: 'high' | 'medium' | 'low';
  closeDate: string;
  contact: string;
  account: string;
  owner: string;
  lastActivity: string;
  daysInStage: number;
};

type PipelineResponse = {
  stages: DealStage[];
  deals: Deal[];
};

export function usePipeline() {
  const { data, error, isLoading, mutate } = useSWR<PipelineResponse>(
    '/pipeline',
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 2000,
      // Cache for 60 seconds, then revalidate
      refreshInterval: 60000,
    }
  );

  return {
    data,
    isLoading,
    error,
    mutate,
  };
}
