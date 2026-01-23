'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { usePermissions } from '@/hooks/convex/usePermissions';
import { OrganizationSettingsClient } from './OrganizationSettingsClient';
import { getOrganization, type Organization } from './actions';

export default function OrganizationSettingsPage() {
  const router = useRouter();
  const { user, canManageSettings, isLoading } = usePermissions();
  const [org, setOrg] = useState<Organization | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user === null) {
      router.push('/signin');
    }
  }, [user, router]);

  useEffect(() => {
    if (user) {
      getOrganization()
        .then(setOrg)
        .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load organization'));
    }
  }, [user]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (user === null) {
    return null;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="text-red-600 dark:text-red-400">{error}</div>
      </div>
    );
  }

  if (org === null) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return <OrganizationSettingsClient initialOrg={org} canEdit={canManageSettings()} />;
}
