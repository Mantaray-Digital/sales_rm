'use client';

import { Dashboard } from '@/components/sections/dashboard/Dashboard';
import { useRouter } from 'next/navigation';
import type { DashboardProps } from '@/../product/sections/dashboard/types';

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

  return (
    <Dashboard
      {...props}
      onTimePeriodChange={(period) => {
        console.log('Time period changed:', period);
        // TODO: Implement time period filtering with URL params
      }}
      onViewDeal={(dealId) => {
        router.push(`/pipeline?deal=${dealId}`);
      }}
      onViewTask={(taskId) => {
        console.log('View task:', taskId);
        // TODO: Navigate to task detail
      }}
      onViewActivity={(activityId) => {
        console.log('View activity:', activityId);
        // TODO: Navigate to activity detail
      }}
      onViewAlert={(alertId) => {
        console.log('View alert:', alertId);
        // TODO: Handle alert
      }}
      onCompleteTask={async (taskId) => {
        console.log('Complete task:', taskId);
        // TODO: Implement server action
      }}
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
