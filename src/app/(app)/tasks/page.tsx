'use client';

import { TasksClient } from './TasksClient';
import { TasksSkeleton } from './TasksSkeleton';
import { useTasks, useMyTasks, useTaskStats } from '@/hooks/convex/useTasks';
import { useUsers } from '@/hooks/convex/useUsers';

export default function TasksPage() {
  const tasksResult = useTasks();
  const myTasks = useMyTasks();
  const stats = useTaskStats();
  const users = useUsers();

  const isLoading = tasksResult === undefined || myTasks === undefined || stats === undefined;

  if (isLoading) {
    return <TasksSkeleton />;
  }

  const normalize = <T extends { priority?: 'HIGH' | 'MEDIUM' | 'LOW' }>(t: T) => ({
    ...t,
    priority: t.priority ?? 'MEDIUM',
  });

  return (
    <TasksClient
      tasks={(tasksResult?.data || []).map(normalize)}
      myTasks={(myTasks || []).map(normalize)}
      stats={stats}
      users={users || []}
    />
  );
}
