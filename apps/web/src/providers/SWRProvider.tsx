'use client';

import { SWRConfig } from 'swr';
import { SessionProvider } from 'next-auth/react';
import { ReactNode } from 'react';
import { swrFetcher } from '@/lib/api';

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
          errorRetryCount: 3,
          errorRetryInterval: 5000,
          keepPreviousData: true, // Show stale data while revalidating
          shouldRetryOnError: true,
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
