'use client';

import { DashboardClient } from './DashboardClient';
import { useDashboard } from '@/hooks/useDashboard';
import { Skeleton } from '@/components/ui/Skeleton';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { data, isLoading, error } = useDashboard();

  useEffect(() => {
    console.log('[Dashboard] State:', { isLoading, hasError: !!error, hasData: !!data });
    if (data) console.log('[Dashboard] Data keys:', Object.keys(data));
    if (error) console.log('[Dashboard] Error:', error);
  }, [data, isLoading, error]);

  // Show loading skeleton
  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton variant="text" width="200px" height="2.5rem" />
          <Skeleton variant="text" width="400px" height="1rem" className="mt-2" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} variant="card" height="120px" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md mx-auto px-6 py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-red-600 dark:text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Failed to Load Dashboard
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            {error instanceof Error ? error.message : 'An error occurred'}
          </p>
        </div>
      </div>
    );
  }

  // If no data yet or data is an error response, show skeleton
  if (!data || ('error' in data)) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton variant="text" width="200px" height="2.5rem" />
          <Skeleton variant="text" width="400px" height="1rem" className="mt-2" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} variant="card" height="120px" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Build safe metrics with defaults for empty state
  const pipelineMetrics = data.pipelineMetrics ?? {
    totalValue: 0,
    weightedValue: 0,
    dealCount: 0,
    dealsByStage: [],
    closingThisMonth: { count: 0, value: 0 },
  };

  const performanceMetrics = data.performanceMetrics ?? {
    winRate: 0,
    closeRate: 0,
    revenueTarget: 100000,
    revenueAchieved: 0,
    revenueProgress: 0,
    dealsWon: 0,
    dealsLost: 0,
    avgDealSize: 0,
    avgSalesCycle: 0,
  };

  // Always show the dashboard - it will display empty states for each section
  return (
    <DashboardClient
      pipelineMetrics={pipelineMetrics}
      performanceMetrics={performanceMetrics}
      dealStages={data.dealStages ?? []}
      deals={data.deals ?? []}
      tasks={data.tasks ?? []}
      activities={data.activities ?? []}
      atRiskAlerts={data.atRiskAlerts ?? []}
      timePeriod="month"
    />
  );
}
