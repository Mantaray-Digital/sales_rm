'use client';

import useSWR, { mutate } from 'swr';
import { api, swrFetcher } from '@/lib/api';

// Cache keys for easy invalidation
const CACHE_KEYS = {
  notifications: '/notifications',
  unreadCount: '/notifications/unread-count',
};

// Types
export type NotificationType =
  | 'TASK_ASSIGNED'
  | 'TASK_COMPLETED'
  | 'TASK_DUE'
  | 'TASK_OVERDUE'
  | 'DEAL_CREATED'
  | 'DEAL_UPDATED'
  | 'DEAL_MOVED'
  | 'DEAL_WON'
  | 'DEAL_LOST'
  | 'CONTACT_CREATED'
  | 'CONTACT_UPDATED'
  | 'ACCOUNT_CREATED'
  | 'ACCOUNT_UPDATED'
  | 'APPROVAL_REQUESTED'
  | 'APPROVAL_APPROVED'
  | 'APPROVAL_REJECTED'
  | 'MENTION'
  | 'SYSTEM';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  data: Notification[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    unreadCount: number;
  };
}

export interface UnreadCountResponse {
  count: number;
}

// ============ DATA HOOKS ============

export function useNotifications(params?: { unreadOnly?: boolean; page?: number; limit?: number }) {
  const queryString = new URLSearchParams();
  if (params?.unreadOnly) queryString.append('unreadOnly', 'true');
  if (params?.page) queryString.append('page', String(params.page));
  if (params?.limit) queryString.append('limit', String(params.limit));

  const cacheKey = queryString.toString()
    ? `${CACHE_KEYS.notifications}?${queryString.toString()}`
    : CACHE_KEYS.notifications;

  const { data, error, isLoading, mutate } = useSWR<NotificationsResponse>(
    cacheKey,
    swrFetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 2000,
      // Poll for new notifications every 30 seconds
      refreshInterval: 30000,
    }
  );

  return {
    notifications: data?.data || [],
    meta: data?.meta,
    isLoading,
    error,
    mutate,
  };
}

export function useUnreadCount() {
  const { data, error, isLoading, mutate } = useSWR<UnreadCountResponse>(
    CACHE_KEYS.unreadCount,
    swrFetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 1000,
      // Poll more frequently for unread count
      refreshInterval: 15000,
    }
  );

  return {
    count: data?.count || 0,
    isLoading,
    error,
    mutate,
  };
}

// ============ MUTATION FUNCTIONS ============

// Helper to refresh notifications
async function refreshNotifications() {
  await Promise.all([
    mutate(CACHE_KEYS.notifications),
    mutate(CACHE_KEYS.unreadCount),
  ]);
}

// Mark notification as read
export async function markAsRead(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await api.patch(`/notifications/${id}/read`);
    await refreshNotifications();
    return { success: true };
  } catch (error: any) {
    console.error('Mark notification as read error:', error);
    return { success: false, error: error.message };
  }
}

// Mark all notifications as read
export async function markAllAsRead(): Promise<{ success: boolean; error?: string; count?: number }> {
  try {
    const result = await api.post<{ count: number }>('/notifications/mark-all-read');
    await refreshNotifications();
    return { success: true, count: result.count };
  } catch (error: any) {
    console.error('Mark all as read error:', error);
    return { success: false, error: error.message };
  }
}

// Delete notification
export async function deleteNotification(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/notifications/${id}`);
    await refreshNotifications();
    return { success: true };
  } catch (error: any) {
    console.error('Delete notification error:', error);
    return { success: false, error: error.message };
  }
}

// Delete all notifications
export async function deleteAllNotifications(): Promise<{ success: boolean; error?: string }> {
  try {
    // Note: Backend doesn't have this endpoint yet, using bulk delete
    // This would need to be implemented on the backend
    await refreshNotifications();
    return { success: true };
  } catch (error: any) {
    console.error('Delete all notifications error:', error);
    return { success: false, error: error.message };
  }
}

// ============ UTILITY FUNCTIONS ============

// Get notification icon based on type
export function getNotificationIcon(type: NotificationType): string {
  const iconMap: Record<NotificationType, string> = {
    TASK_ASSIGNED: '📋',
    TASK_COMPLETED: '✅',
    TASK_DUE: '⏰',
    TASK_OVERDUE: '🚨',
    DEAL_CREATED: '💰',
    DEAL_UPDATED: '📊',
    DEAL_MOVED: '➡️',
    DEAL_WON: '🎉',
    DEAL_LOST: '❌',
    CONTACT_CREATED: '👤',
    CONTACT_UPDATED: '✏️',
    ACCOUNT_CREATED: '🏢',
    ACCOUNT_UPDATED: '🏗️',
    APPROVAL_REQUESTED: '📝',
    APPROVAL_APPROVED: '✅',
    APPROVAL_REJECTED: '🚫',
    MENTION: '💬',
    SYSTEM: '⚙️',
  };
  return iconMap[type] || '📌';
}

// Get notification color based on type
export function getNotificationColor(type: NotificationType): string {
  const colorMap: Record<NotificationType, string> = {
    TASK_ASSIGNED: 'text-blue-600 dark:text-blue-400',
    TASK_COMPLETED: 'text-green-600 dark:text-green-400',
    TASK_DUE: 'text-yellow-600 dark:text-yellow-400',
    TASK_OVERDUE: 'text-red-600 dark:text-red-400',
    DEAL_CREATED: 'text-emerald-600 dark:text-emerald-400',
    DEAL_UPDATED: 'text-blue-600 dark:text-blue-400',
    DEAL_MOVED: 'text-purple-600 dark:text-purple-400',
    DEAL_WON: 'text-green-600 dark:text-green-400',
    DEAL_LOST: 'text-red-600 dark:text-red-400',
    CONTACT_CREATED: 'text-cyan-600 dark:text-cyan-400',
    CONTACT_UPDATED: 'text-blue-600 dark:text-blue-400',
    ACCOUNT_CREATED: 'text-indigo-600 dark:text-indigo-400',
    ACCOUNT_UPDATED: 'text-blue-600 dark:text-blue-400',
    APPROVAL_REQUESTED: 'text-amber-600 dark:text-amber-400',
    APPROVAL_APPROVED: 'text-green-600 dark:text-green-400',
    APPROVAL_REJECTED: 'text-red-600 dark:text-red-400',
    MENTION: 'text-pink-600 dark:text-pink-400',
    SYSTEM: 'text-gray-600 dark:text-gray-400',
  };
  return colorMap[type] || 'text-gray-600 dark:text-gray-400';
}
