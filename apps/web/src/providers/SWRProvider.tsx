'use client';

import { SWRConfig } from 'swr';
import { ReactNode } from 'react';
import { api } from '@/lib/api-client';

interface SWRProviderProps {
  children: ReactNode;
}

export function SWRProvider({ children }: SWRProviderProps) {
  return (
    <SWRConfig
      value={{
        fetcher: async (url: string) => {
          try {
            return await api.get(url);
          } catch (error) {
            // Re-throw to let SWR handle the error
            throw error;
          }
        },
        // Global SWR configuration
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
        revalidateOnMount: true,
        refreshInterval: 0, // Don't auto-refresh by default
        dedupingInterval: 2000, // Dedupe requests within 2 seconds
        focusThrottleInterval: 5000, // Throttle focus revalidation to 5 seconds
        loadingTimeout: 10000, // Timeout after 10 seconds
        errorRetryCount: 3, // Retry failed requests 3 times
        errorRetryInterval: 5000, // Retry every 5 seconds
        // Use optimistic updates by default
        keepPreviousData: true,
        // Cache strategy
        shouldRetryOnError: true,
        // Error handling
        onError: (error) => {
          console.error('SWR Error:', error);
        },
        // Loading states
        onLoadingSlow: (key, config) => {
          console.warn('SWR Loading Slow:', key, config);
        },
      }}
    >
      {children}
    </SWRConfig>
  );
}
