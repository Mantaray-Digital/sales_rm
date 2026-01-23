'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { usePermissions } from '@/hooks/convex/usePermissions';
import { BillingSettingsClient } from './BillingSettingsClient';

export default function BillingSettingsPage() {
  const router = useRouter();
  const { user, canManageSettings, isLoading } = usePermissions();

  useEffect(() => {
    if (user === null) {
      router.push('/signin');
    }
  }, [user, router]);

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

  return <BillingSettingsClient canEdit={canManageSettings()} />;
}
