'use client';

import { SWRConfig } from 'swr';
import { ReactNode } from 'react';
import { getSession } from 'next-auth/react';

interface SWRProviderProps {
  children: ReactNode;
}

function getApiBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  return 'http://localhost:3001/api/v1';
}

export function SWRProvider({ children }: SWRProviderProps) {
  const baseUrl = getApiBaseUrl();

  return (
    <SWRConfig
      value={{
        fetcher: async (url: string) => {
          const session = await getSession();

          const headers: HeadersInit = {
            'Content-Type': 'application/json',
          };

          if (session?.accessToken) {
            headers.Authorization = `Bearer ${session.accessToken}`;
          }

          const res = await fetch(`${baseUrl}${url}`, {
            method: 'GET',
            headers,
          });

          if (!res.ok) {
            const error = new Error('API request failed');
            throw error;
          }

          return res.json();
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
