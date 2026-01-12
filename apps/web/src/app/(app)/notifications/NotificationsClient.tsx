'use client';

import { useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Filter,
  Search,
  ChevronDown,
} from 'lucide-react';
import {
  useNotifications,
  useUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getNotificationIcon,
  getNotificationColor,
  type NotificationType,
} from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';

type TabType = 'all' | 'unread';

export function NotificationsClient() {
  const [activeTab, setActiveTab] = useState<TabType>('unread');
  const [selectedType, setSelectedType] = useState<NotificationType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch notifications based on active tab
  const { notifications, meta, isLoading } = useNotifications({
    unreadOnly: activeTab === 'unread',
    limit: 50,
  });

  const { count } = useUnreadCount();

  // Filter notifications by type and search query
  const filteredNotifications = notifications.filter((notification) => {
    const matchesType = selectedType === 'all' || notification.type === selectedType;
    const matchesSearch =
      !searchQuery ||
      notification.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notification.message.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const handleMarkAsRead = async (id: string) => {
    await markAsRead(id);
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    // If we're on unread tab and all are marked as read, show all notifications
    if (activeTab === 'unread' && count === filteredNotifications.length) {
      setActiveTab('all');
    }
  };

  const handleDelete = async (id: string) => {
    await deleteNotification(id);
  };

  const formatTime = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch {
      return 'Just now';
    }
  };

  return (
    <div className="h-full flex flex-col bg-zinc-50 dark:bg-zinc-900">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700 flex-shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Bell className="w-6 h-6 text-zinc-600 dark:text-zinc-400" />
              <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                Notifications
              </h1>
              {count > 0 && (
                <span className="px-2 py-1 text-sm font-medium bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-400 rounded-full">
                  {count} unread
                </span>
              )}
            </div>

            {/* Bulk Actions */}
            {count > 1 && (
              <button
                onClick={handleMarkAllAsRead}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-700 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-600 transition-colors"
              >
                <CheckCheck className="w-4 h-4" />
                Mark all as read
              </button>
            )}
          </div>

          {/* Tabs and Filters */}
          <div className="flex items-center gap-4 pb-4">
            {/* Tabs */}
            <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-700 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('unread')}
                className={`
                  px-4 py-2 text-sm font-medium rounded-md transition-colors
                  ${activeTab === 'unread'
                    ? 'bg-white dark:bg-zinc-600 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }
                `}
              >
                Unread
                {count > 0 && (
                  <span className="ml-2 px-1.5 py-0.5 text-xs bg-orange-500 text-white rounded-full">
                    {count}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('all')}
                className={`
                  px-4 py-2 text-sm font-medium rounded-md transition-colors
                  ${activeTab === 'all'
                    ? 'bg-white dark:bg-zinc-600 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }
                `}
              >
                All
                {meta?.total !== undefined && (
                  <span className="ml-2 px-1.5 py-0.5 text-xs bg-zinc-300 dark:bg-zinc-500 text-zinc-700 dark:text-zinc-200 rounded-full">
                    {meta.total}
                  </span>
                )}
              </button>
            </div>

            {/* Type Filter */}
            <div className="relative">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as NotificationType | 'all')}
                className="appearance-none pl-10 pr-10 py-2 text-sm bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="all">All Types</option>
                <option value="TASK_ASSIGNED">Task Assigned</option>
                <option value="TASK_COMPLETED">Task Completed</option>
                <option value="TASK_DUE">Task Due</option>
                <option value="TASK_OVERDUE">Task Overdue</option>
                <option value="DEAL_CREATED">Deal Created</option>
                <option value="DEAL_UPDATED">Deal Updated</option>
                <option value="DEAL_MOVED">Deal Moved</option>
                <option value="DEAL_WON">Deal Won</option>
                <option value="DEAL_LOST">Deal Lost</option>
                <option value="CONTACT_CREATED">Contact Created</option>
                <option value="CONTACT_UPDATED">Contact Updated</option>
                <option value="ACCOUNT_CREATED">Account Created</option>
                <option value="ACCOUNT_UPDATED">Account Updated</option>
                <option value="APPROVAL_REQUESTED">Approval Requested</option>
                <option value="APPROVAL_APPROVED">Approval Approved</option>
                <option value="APPROVAL_REJECTED">Approval Rejected</option>
                <option value="MENTION">Mention</option>
                <option value="SYSTEM">System</option>
              </select>
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
            </div>

            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notifications..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="flex-1 overflow-auto max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
            <Bell className="w-16 h-16 mb-4 opacity-50" />
            <p className="text-lg font-medium">No notifications found</p>
            <p className="text-sm">
              {searchQuery || selectedType !== 'all'
                ? 'Try adjusting your filters'
                : activeTab === 'unread'
                ? "You're all caught up!"
                : 'No notifications yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`
                  group relative bg-white dark:bg-zinc-800 rounded-lg border transition-all
                  ${notification.readAt
                    ? 'border-zinc-200 dark:border-zinc-700 opacity-75'
                    : 'border-orange-200 dark:border-orange-900 shadow-sm'
                  }
                  hover:border-zinc-300 dark:hover:border-zinc-600 hover:shadow-md
                `}
              >
                <div className="flex items-start gap-4 p-4">
                  {/* Icon */}
                  <span
                    className={`flex-shrink-0 text-2xl ${getNotificationColor(notification.type)}`}
                  >
                    {getNotificationIcon(notification.type)}
                  </span>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {notification.title}
                          {notification.readAt === null && (
                            <span className="ml-2 inline-block w-2 h-2 bg-orange-500 rounded-full" />
                          )}
                        </p>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-2">
                          {formatTime(notification.createdAt)}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {notification.readAt === null && (
                          <button
                            onClick={() => handleMarkAsRead(notification.id)}
                            className="p-2 text-zinc-400 hover:text-green-600 dark:hover:text-green-400 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                            title="Mark as read"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(notification.id)}
                          className="p-2 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Action Link */}
                    {notification.actionUrl && (
                      <a
                        href={notification.actionUrl}
                        className="inline-flex items-center gap-1 mt-2 text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300"
                      >
                        View details
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Info */}
        {meta && filteredNotifications.length > 0 && (
          <div className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Showing {filteredNotifications.length} of {meta.total} notifications
            {meta.totalPages > 1 && ` (page ${meta.page} of ${meta.totalPages})`}
          </div>
        )}
      </div>
    </div>
  );
}
