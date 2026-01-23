'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { usePermissions, useCanViewTeamData } from '@/hooks/convex/usePermissions';
import { TeamActivityClient } from './TeamActivityClient';
import { getTeamActivity, getActivitySummary, getTeamMembers } from './actions';
import { Activity } from 'lucide-react';

export default function TeamActivityPage() {
  const router = useRouter();
  const { user, isLoading } = usePermissions();
  const canViewTeamData = useCanViewTeamData();
  const [activity, setActivity] = useState<any | null>(null);
  const [summary, setSummary] = useState<any | null>(null);
  const [teamMembers, setTeamMembers] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user === null) {
      router.push('/signin');
    } else if (user && !canViewTeamData) {
      router.push('/');
    }
  }, [user, canViewTeamData, router]);

  useEffect(() => {
    if (user && canViewTeamData) {
      Promise.all([
        getTeamActivity({ page: 1, limit: 50 }),
        getActivitySummary('week'),
        getTeamMembers(),
      ])
        .then(([activityData, summaryData, membersData]) => {
          setActivity(activityData);
          setSummary(summaryData);
          setTeamMembers(membersData);
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'An error occurred'));
    }
  }, [user, canViewTeamData]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (user === null || !canViewTeamData) {
    return null;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md mx-auto px-6 py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <Activity className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Failed to Load Activity
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">{error}</p>
        </div>
      </div>
    );
  }

  if (activity === null || summary === null || teamMembers === null) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <TeamActivityClient
      initialActivity={activity}
      initialSummary={summary}
      teamMembers={teamMembers}
    />
  );
}
