'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useCurrentUser } from '@/hooks/convex/useAuth';
import { NotificationsClient } from './NotificationsClient';

export default function NotificationsPage() {
  const router = useRouter();
  const user = useCurrentUser();

  useEffect(() => {
    // Redirect to signin if not authenticated (user is null after loading)
    if (user === null) {
      router.push('/signin');
    }
  }, [user, router]);

  // Still loading
  if (user === undefined) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  // Not authenticated
  if (user === null) {
    return null;
  }

  return <NotificationsClient />;
}
