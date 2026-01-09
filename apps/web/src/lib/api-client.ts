import { auth, signOut } from '@/auth';
import { redirect } from 'next/navigation';

export class AuthError extends Error {
  constructor(message: string = 'Session expired') {
    super(message);
    this.name = 'AuthError';
  }
}

function getApiBaseUrl(): string {
  // Explicit override takes precedence
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }

  // Vercel preview environment → Railway preview environment
  if (
    process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_PULL_REQUEST_ID
  ) {
    return `https://salesrm-api-pr-${process.env.VERCEL_GIT_PULL_REQUEST_ID}.up.railway.app/api/v1`;
  }

  // Vercel production
  if (process.env.VERCEL_ENV === 'production') {
    return 'https://salesrm-api-production.up.railway.app/api/v1';
  }

  // Local development fallback
  return 'http://localhost:3002/api/v1';
}

class ApiClient {
  private baseUrl = getApiBaseUrl();

  private async getHeaders() {
    const session = await auth();

    // Check if session has an error (token refresh failed)
    if (session?.error === 'RefreshTokenError') {
      await signOut({ redirect: false });
      redirect('/signin');
    }

    return {
      'Content-Type': 'application/json',
      ...(session?.accessToken && {
        Authorization: `Bearer ${session.accessToken}`,
      }),
    };
  }

  private async handleResponse<T>(res: Response): Promise<T> {
    if (res.status === 401) {
      // Token is invalid/expired and refresh failed
      await signOut({ redirect: false });
      redirect('/signin');
    }

    if (!res.ok) {
      const error = await res.text();
      throw new Error(`API Error: ${res.status} - ${error}`);
    }

    return res.json();
  }

  async get<T>(path: string, params?: Record<string, any>): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: await this.getHeaders(),
      cache: 'no-store',
    });

    return this.handleResponse<T>(res);
  }

  async post<T>(path: string, data: any): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: await this.getHeaders(),
      body: JSON.stringify(data),
    });

    return this.handleResponse<T>(res);
  }

  async patch<T>(path: string, data: any): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'PATCH',
      headers: await this.getHeaders(),
      body: JSON.stringify(data),
    });

    return this.handleResponse<T>(res);
  }

  async delete<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'DELETE',
      headers: await this.getHeaders(),
    });

    return this.handleResponse<T>(res);
  }

  async upload<T>(path: string, formData: FormData): Promise<T> {
    const session = await auth();

    // Check if session has an error (token refresh failed)
    if (session?.error === 'RefreshTokenError') {
      await signOut({ redirect: false });
      redirect('/signin');
    }

    const headers: HeadersInit = {};

    if (session?.accessToken) {
      headers.Authorization = `Bearer ${session.accessToken}`;
    }
    // Don't set Content-Type - let browser set it with boundary for multipart/form-data

    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    return this.handleResponse<T>(res);
  }
}

export const api = new ApiClient();
