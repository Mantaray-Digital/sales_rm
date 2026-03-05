'use client';

/**
 * Legacy REST API utility - kept for SWR compatibility
 * 
 * NOTE: This file is deprecated. The app now uses Convex for data fetching.
 * SWR is still configured but most components should use Convex hooks directly.
 */

function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? '';
}

const baseUrl = getApiBaseUrl();

async function getAuthHeaders(): Promise<HeadersInit> {
  return { 'Content-Type': 'application/json' };
}

// Custom error class for auth errors - SWR won't retry these
export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errorText = await res.text();
    let errorMessage = `API Error: ${res.status}`;
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.message || errorJson.error || errorMessage;
    } catch {
      errorMessage = errorText || errorMessage;
    }

    // Don't retry on auth errors
    if (res.status === 401 || res.status === 403) {
      throw new AuthError(errorMessage, res.status);
    }

    throw new Error(errorMessage);
  }

  return res.json();
}

/**
 * Client-side API utility for making authenticated requests
 * Used by SWR hooks and mutation functions
 */
export const api = {
  async get<T>(path: string, params?: Record<string, any>): Promise<T> {
    const url = new URL(`${baseUrl}${path}`);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: await getAuthHeaders(),
    });

    return handleResponse<T>(res);
  },

  async post<T>(path: string, data?: any): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: data ? JSON.stringify(data) : undefined,
    });

    return handleResponse<T>(res);
  },

  async patch<T>(path: string, data?: any): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'PATCH',
      headers: await getAuthHeaders(),
      body: data ? JSON.stringify(data) : undefined,
    });

    return handleResponse<T>(res);
  },

  async delete<T>(path: string): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'DELETE',
      headers: await getAuthHeaders(),
    });

    return handleResponse<T>(res);
  },
};

/**
 * SWR fetcher that uses the api utility
 * This replaces the fetcher in SWRProvider
 */
export async function swrFetcher<T>(url: string): Promise<T> {
  return api.get<T>(url);
}
