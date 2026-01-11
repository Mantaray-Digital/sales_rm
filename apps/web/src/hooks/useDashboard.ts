'use client';

import useSWR from 'swr';
import type {
  PipelineMetrics,
  PerformanceMetrics,
  DealStage,
  Deal,
  Task,
  Activity,
  AtRiskAlert,
} from '@/components/sections/dashboard/types';

type DashboardStats = {
  pipelineMetrics: PipelineMetrics;
  performanceMetrics: PerformanceMetrics;
  dealStages: DealStage[];
  deals: Deal[];
  tasks: Task[];
  activities: Activity[];
  atRiskAlerts: AtRiskAlert[];
};

export function useDashboard() {
  const { data, error, isLoading, mutate } = useSWR<DashboardStats>(
    '/dashboard/stats',
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 2000,
      // Cache for 30 seconds, then revalidate
      refreshInterval: 30000,
    }
  );

  return {
    data,
    isLoading,
    error,
    mutate,
  };
}
