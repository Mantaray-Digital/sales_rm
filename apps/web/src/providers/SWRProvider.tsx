'use client';

import { SWRConfig, useSWRConfig } from 'swr';
import { SessionProvider, useSession } from 'next-auth/react';
import { ReactNode, useEffect, useRef } from 'react';
import { swrFetcher, AuthError } from '@/lib/api';

interface SWRProviderProps {
  children: ReactNode;
}

// Component that clears SWR cache when user changes
function CacheClearer({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const { cache, mutate } = useSWRConfig();
  const previousUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const currentUserId = session?.user?.id ?? null;
    const previousUserId = previousUserIdRef.current;

    // On first load, just set the ref
    if (previousUserId === undefined) {
      previousUserIdRef.current = currentUserId;
      return;
    }

    // If user changed (including sign out), clear all cached data
    if (previousUserId !== currentUserId) {
      console.log('User changed, clearing SWR cache');

      // Clear all cache entries
      if (cache instanceof Map) {
        cache.clear();
      }

      // Trigger revalidation of all keys
      mutate(() => true, undefined, { revalidate: false });

      previousUserIdRef.current = currentUserId;
    }
  }, [session?.user?.id, cache, mutate]);

  // Show loading state while determining auth status
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
      </div>
    );
  }

  return <>{children}</>;
}

export function SWRProvider({ children }: SWRProviderProps) {
  return (
    <SessionProvider>
      <SWRConfig
        value={{
          fetcher: swrFetcher,
          // Global SWR configuration
          revalidateOnFocus: false, // Don't refetch on window focus
          revalidateOnReconnect: true,
          revalidateOnMount: true,
          refreshInterval: 0, // Don't auto-refresh
          dedupingInterval: 2000, // Dedupe requests within 2 seconds
          focusThrottleInterval: 5000,
          loadingTimeout: 10000,
          errorRetryCount: 1, // Only retry once on error
          errorRetryInterval: 30000, // Wait 30 seconds before retry
          keepPreviousData: false, // Don't keep previous data - prevents stale data across sessions
          shouldRetryOnError: (error) => {
            // Don't retry on auth errors
            if (error instanceof AuthError) return false;
            return true;
          },
          onError: (error) => {
            console.error('SWR Error:', error);
          },
        }}
      >
        <CacheClearer>{children}</CacheClearer>
      </SWRConfig>
    </SessionProvider>
  );
}
