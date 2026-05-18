'use client';

import { Dashboard } from '@/components/sections/dashboard/Dashboard';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCompleteTask } from '@/hooks/convex/useTasks';
import type { DashboardProps } from '@/components/sections/dashboard/types';
import type { Id } from '@/convex/_generated/dataModel';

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
      await completeTask(taskId as Id<'tasks'>);
    } catch (error) {
      console.error('Failed to complete task:', error);
    }
  };

  const handleViewAlert = (alertId: string) => {
    const alert = props.atRiskAlerts.find((a) => a.id === alertId);
    if (!alert?.linkedTo) {
      router.push('/notifications');
      return;
    }
    switch (alert.linkedTo.type) {
      case 'deal':
        router.push(`/pipeline?deal=${alert.linkedTo.id}`);
        return;
      case 'contact':
        router.push(`/contacts?id=${alert.linkedTo.id}`);
        return;
      case 'account':
        router.push(`/contacts?account=${alert.linkedTo.id}`);
        return;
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
      onViewAlert={handleViewAlert}
      onCompleteTask={handleCompleteTask}
      onCreateDeal={() => {
        router.push('/pipeline?create=true');
      }}
      onCreateContact={() => {
        router.push('/contacts?create=true');
      }}
      onCreateTask={() => {
        router.push('/tasks?create=true');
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
