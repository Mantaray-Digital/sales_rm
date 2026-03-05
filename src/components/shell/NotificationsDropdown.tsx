'use client';

import { useState, useRef, useEffect } from 'react';
import { Bell, X, Check, CheckCheck, Trash2 } from 'lucide-react';
import Link from 'next/link';
import {
  useNotifications,
  useUnreadCount,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  useDeleteNotification,
  getNotificationIcon,
  getNotificationColor,
  type NotificationType,
} from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import type { Id } from '@/convex/_generated/dataModel';

interface NotificationsDropdownProps {
  className?: string;
}

interface Notification {
  _id: Id<'notifications'>;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  readAt?: number;
  _creationTime: number;
}

export function NotificationsDropdown({ className = '' }: NotificationsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const notificationsData = useNotifications({ unreadOnly: true, limit: 5 });
  const unreadCountData = useUnreadCount();
  const { markAsRead } = useMarkNotificationAsRead();
  const { markAllAsRead } = useMarkAllNotificationsAsRead();
  const { deleteNotification } = useDeleteNotification();

  const notifications: Notification[] = notificationsData ?? [];
  const count = unreadCountData?.count ?? 0;
  const isLoading = notificationsData === undefined;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (id: Id<'notifications'>, event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    await markAsRead(id);
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const handleDelete = async (id: Id<'notifications'>, event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    await deleteNotification(id);
  };

  const formatTime = (timestamp: number) => {
    try {
      return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
    } catch {
      return 'Just now';
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          relative p-2 rounded-lg transition-all
          ${isOpen
            ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
            : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }
        `}
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {count > 0 && (
          <span
            className={`
              absolute -top-1 -right-1 flex items-center justify-center
              min-w-[18px] h-[18px] px-1
              text-xs font-semibold
              ${count > 5
                ? 'bg-orange-500 text-white'
                : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
              }
              rounded-full
            `}
          >
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
              Notifications
              {count > 0 && (
                <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">
                  ({count} unread)
                </span>
              )}
            </h3>
            <div className="flex items-center gap-2">
              {count > 1 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="p-1 text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-zinc-500 dark:text-zinc-400">
                <Bell className="w-12 h-12 mb-2 opacity-50" />
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-700">
                {notifications.map((notification) => (
                  <div
                    key={notification._id}
                    className="group relative px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex-shrink-0 text-xl ${getNotificationColor(notification.type as NotificationType)}`}
                      >
                        {getNotificationIcon(notification.type as NotificationType)}
                      </span>

                      <div className="flex-1 min-w-0">
                        {notification.link ? (
                          <Link
                            href={notification.link}
                            onClick={() => setIsOpen(false)}
                            className="block"
                          >
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {notification.title}
                            </p>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                              {notification.message}
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-1">
                              {formatTime(notification._creationTime)}
                            </p>
                          </Link>
                        ) : (
                          <>
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {notification.title}
                            </p>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                              {notification.message}
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-1">
                              {formatTime(notification._creationTime)}
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white dark:bg-zinc-900 pl-2">
                      <button
                        onClick={(e) => handleMarkAsRead(notification._id, e)}
                        className="p-1 text-zinc-400 hover:text-green-600 dark:hover:text-green-400 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        title="Mark as read"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => handleDelete(notification._id, e)}
                        className="p-1 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-700">
            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              className="block text-center text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
