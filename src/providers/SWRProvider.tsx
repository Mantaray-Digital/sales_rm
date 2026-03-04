'use client';

import { SWRConfig, useSWRConfig } from 'swr';
import { ReactNode, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { swrFetcher, AuthError } from '@/lib/api';
import { useCurrentUser, useSessionId } from '@/hooks/convex/useAuth';

interface SWRProviderProps {
  children: ReactNode;
}

const AUTH_PAGES = ['/signin', '/signup', '/forgot-password', '/reset-password'];

function CacheClearer({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const sessionId = useSessionId();
  const user = useCurrentUser();
  const { cache, mutate } = useSWRConfig();
  const previousUserIdRef = useRef<string | null | undefined>(undefined);

  const isAuthPage = AUTH_PAGES.some((page) => pathname?.startsWith(page));
  const isLoading = sessionId !== null && user === undefined;

  useEffect(() => {
    const currentUserId = user?._id ?? null;
    const previousUserId = previousUserIdRef.current;

    if (previousUserId === undefined) {
      previousUserIdRef.current = currentUserId;
      return;
    }

    if (previousUserId !== currentUserId) {
      console.log('User changed, clearing SWR cache');

      if (cache instanceof Map) {
        cache.clear();
      }

      mutate(() => true, undefined, { revalidate: false });

      previousUserIdRef.current = currentUserId;
    }
  }, [user?._id, cache, mutate]);

  if (isLoading && !isAuthPage) {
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
  );
}
