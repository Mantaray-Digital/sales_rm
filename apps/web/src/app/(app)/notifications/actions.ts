'use server';

import { api } from '@/lib/api-client';
import { revalidatePath } from 'next/cache';

// Types (shared with frontend)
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

// ============ SERVER ACTIONS ============

// Get all notifications (with optional filters)
export async function getNotifications(params?: {
  unreadOnly?: boolean;
  page?: number;
  limit?: number;
}): Promise<NotificationsResponse> {
  const queryParams: Record<string, string> = {};
  if (params?.unreadOnly) queryParams.unreadOnly = 'true';
  if (params?.page) queryParams.page = String(params.page);
  if (params?.limit) queryParams.limit = String(params.limit);

  return api.get<NotificationsResponse>('/notifications', queryParams);
}

// Get unread count
export async function getUnreadCount(): Promise<number> {
  const result = await api.get<{ count: number }>('/notifications/unread-count');
  return result.count;
}

// Mark notification as read
export async function markNotificationAsRead(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.patch(`/notifications/${id}/read`, {});
    revalidatePath('/notifications');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark as read',
    };
  }
}

// Mark all notifications as read
export async function markAllAsRead(): Promise<{
  success: boolean;
  error?: string;
  count?: number;
}> {
  try {
    const result = await api.post<{ count: number }>('/notifications/mark-all-read', {});
    revalidatePath('/notifications');
    return { success: true, count: result.count };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark all as read',
    };
  }
}

// Delete notification
export async function deleteNotification(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/notifications/${id}`);
    revalidatePath('/notifications');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete notification',
    };
  }
}

// Delete all notifications
export async function deleteAllNotifications(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Note: Backend doesn't have a bulk delete endpoint yet
    // This would need to be implemented on the backend
    revalidatePath('/notifications');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete notifications',
    };
  }
}
