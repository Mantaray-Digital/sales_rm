'use client';

export {
  useNotifications,
  useUnreadNotificationCount as useUnreadCount,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  useDeleteNotification,
} from './convex/useNotifications';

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
