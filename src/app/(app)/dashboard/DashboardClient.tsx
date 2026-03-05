'use client';

import { Dashboard } from '@/components/sections/dashboard/Dashboard';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCompleteTask } from '@/hooks/convex/useTasks';
import type { DashboardProps } from '@/components/sections/dashboard/types';

type DashboardClientProps = Omit<
  DashboardProps,
  | 'onTimePeriodChange'
  | 'onViewDeal'
  | 'onViewTask'
  | 'onViewActivity'
  | 'onViewAlert'
  | 'onCompleteTask'
  | 'onCreateDeal'
  | 'onCreateContact'
  | 'onCreateTask'
  | 'onLogActivity'
  | 'onViewPipeline'
  | 'onViewAnalytics'
>;

export function DashboardClient(props: DashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { completeTask } = useCompleteTask();

  const handleTimePeriodChange = (period: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('period', period);
    router.push(`/dashboard?${params.toString()}`);
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      await completeTask(taskId as any);
    } catch (error) {
      console.error('Failed to complete task:', error);
    }
  };

  return (
    <Dashboard
      {...props}
      onTimePeriodChange={handleTimePeriodChange}
      onViewDeal={(dealId: string) => {
        router.push(`/pipeline?deal=${dealId}`);
      }}
      onViewTask={(taskId: string) => {
        router.push(`/activities?task=${taskId}`);
      }}
      onViewActivity={(activityId: string) => {
        router.push(`/activities?activity=${activityId}`);
      }}
      onViewAlert={(alertId: string) => {
        console.log('View alert:', alertId);
        // TODO: Open alert detail modal or navigate
      }}
      onCompleteTask={handleCompleteTask}
      onCreateDeal={() => {
        router.push('/pipeline?create=true');
      }}
      onCreateContact={() => {
        router.push('/contacts?create=true');
      }}
      onCreateTask={() => {
        console.log('Create task');
        // TODO: Open task modal
      }}
      onLogActivity={() => {
        router.push('/activities?create=true');
      }}
      onViewPipeline={() => {
        router.push('/pipeline');
      }}
      onViewAnalytics={() => {
        router.push('/analytics');
      }}
    />
  );
}
