'use client';

import { SWRConfig } from 'swr';
import { SessionProvider } from 'next-auth/react';
import { ReactNode } from 'react';
import { swrFetcher, AuthError } from '@/lib/api';

interface SWRProviderProps {
  children: ReactNode;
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
          keepPreviousData: true, // Show stale data while revalidating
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
        {children}
      </SWRConfig>
    </SessionProvider>
  );
}
