'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  User,
  Calendar,
  Filter,
  RefreshCw,
  Users,
  FileText,
  BarChart3,
  AlertCircle,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import {
  getTeamActivity,
  getActivitySummary,
  type ActivityLog,
  type ActivitySummary,
  type TeamMember,
} from './actions';

interface TeamActivityClientProps {
  initialActivity: {
    data: ActivityLog[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  };
  initialSummary: ActivitySummary;
  teamMembers: TeamMember[];
}

const ENTITY_TYPES = [
  { value: '', label: 'All Entities' },
  { value: 'DEAL', label: 'Deals' },
  { value: 'CONTACT', label: 'Contacts' },
  { value: 'ACCOUNT', label: 'Accounts' },
  { value: 'ACTIVITY', label: 'Activities' },
  { value: 'TASK', label: 'Tasks' },
];

const ACTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'CREATE', label: 'Create' },
  { value: 'UPDATE', label: 'Update' },
  { value: 'DELETE', label: 'Delete' },
];

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400',
  UPDATE: 'bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400',
  DELETE: 'bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400',
};

export function TeamActivityClient({
  initialActivity,
  initialSummary,
  teamMembers,
}: TeamActivityClientProps) {
  const [activity, setActivity] = useState(initialActivity);
  const [summary, setSummary] = useState(initialSummary);
  const [isLoading, setIsLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filters, setFilters] = useState({
    userId: '',
    entityType: '',
    action: '',
    period: 'week' as 'day' | 'week' | 'month',
  });

  const [page, setPage] = useState(1);

  const loadActivity = useCallback(async (newPage = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getTeamActivity({
        page: newPage,
        limit: 50,
        userId: filters.userId || undefined,
        entityType: filters.entityType || undefined,
        action: filters.action || undefined,
      });
      setActivity(result);
      setPage(newPage);
    } catch (err) {
      console.error('Failed to load activity:', err);
      setError(err instanceof Error ? err.message : 'Failed to load team activity');
    } finally {
      setIsLoading(false);
    }
  }, [filters.userId, filters.entityType, filters.action]);

  const loadSummary = useCallback(async () => {
    try {
      const result = await getActivitySummary(filters.period);
      setSummary(result);
    } catch (err) {
      console.error('Failed to load summary:', err);
      // Summary error is less critical, don't set main error state
    }
  }, [filters.period]);

  useEffect(() => {
    loadActivity(1);
    loadSummary();
  }, [loadActivity, loadSummary]);

  const handleRetry = () => {
    setError(null);
    loadActivity(page);
    loadSummary();
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
                <Activity className="w-6 h-6 text-orange-500" />
                Team Activity
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Monitor your team&apos;s actions and performance
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={filters.period}
                onChange={(e) => setFilters({ ...filters, period: e.target.value as 'day' | 'week' | 'month' })}
                className="px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
              >
                <option value="day">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`px-3 py-2 border rounded-lg text-sm flex items-center gap-2 ${
                  showFilters
                    ? 'bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800 text-orange-600'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
              <button
                onClick={() => loadActivity(page)}
                disabled={isLoading}
                className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <RefreshCw className={`w-5 h-5 text-zinc-600 dark:text-zinc-400 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="mt-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Team Member
                  </label>
                  <select
                    value={filters.userId}
                    onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                  >
                    <option value="">All Members</option>
                    {teamMembers.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Entity Type
                  </label>
                  <select
                    value={filters.entityType}
                    onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                  >
                    {ENTITY_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Action
                  </label>
                  <select
                    value={filters.action}
                    onChange={(e) => setFilters({ ...filters, action: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm"
                  >
                    {ACTIONS.map((action) => (
                      <option key={action.value} value={action.value}>
                        {action.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="max-w-6xl mx-auto px-6 pt-6">
          <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
            <button
              onClick={handleRetry}
              className="text-sm text-red-600 dark:text-red-400 hover:underline font-medium"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="max-w-6xl mx-auto px-6 py-6">
        <div className="grid grid-cols-3 gap-4 mb-6">
          {/* By User */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-orange-500" />
              <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Top Contributors</h3>
            </div>
            <div className="space-y-2">
              {summary.byUser.slice(0, 5).map((item, index) => (
                <div key={item.user?.id || index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                      {item.user?.avatarUrl ? (
                        <img src={item.user.avatarUrl} alt="" className="w-6 h-6 rounded-full" />
                      ) : (
                        <User className="w-3 h-3 text-zinc-400" />
                      )}
                    </div>
                    <span className="text-sm text-zinc-700 dark:text-zinc-300">
                      {item.user?.name || 'Unknown'}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {item.count}
                  </span>
                </div>
              ))}
              {summary.byUser.length === 0 && (
                <p className="text-sm text-zinc-500">No activity yet</p>
              )}
            </div>
          </div>

          {/* By Entity */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-blue-500" />
              <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">By Entity Type</h3>
            </div>
            <div className="space-y-2">
              {summary.byEntityType.slice(0, 5).map((item) => (
                <div key={item.entityType} className="flex items-center justify-between">
                  <span className="text-sm text-zinc-700 dark:text-zinc-300 capitalize">
                    {item.entityType.toLowerCase()}
                  </span>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {item.count}
                  </span>
                </div>
              ))}
              {summary.byEntityType.length === 0 && (
                <p className="text-sm text-zinc-500">No activity yet</p>
              )}
            </div>
          </div>

          {/* By Action */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-green-500" />
              <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">By Action</h3>
            </div>
            <div className="space-y-2">
              {summary.byAction.map((item) => (
                <div key={item.action} className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${ACTION_COLORS[item.action] || 'bg-zinc-100 text-zinc-600'}`}>
                    {item.action}
                  </span>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {item.count}
                  </span>
                </div>
              ))}
              {summary.byAction.length === 0 && (
                <p className="text-sm text-zinc-500">No activity yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
              Activity Feed
            </h3>
            <p className="text-sm text-zinc-500 mt-1">
              {activity.meta.total} total activities
            </p>
          </div>

          {activity.data.length === 0 ? (
            <div className="p-12 text-center">
              <Activity className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
              <p className="text-zinc-600 dark:text-zinc-400">No activity found</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {activity.data.map((log) => (
                <div key={log.id} className="px-5 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                      {log.user?.avatarUrl ? (
                        <img src={log.user.avatarUrl} alt="" className="w-8 h-8 rounded-full" />
                      ) : (
                        <User className="w-4 h-4 text-zinc-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-zinc-900 dark:text-zinc-100">
                        <span className="font-medium">{log.user?.name ?? 'Unknown'}</span>
                        {' '}
                        <span className={`px-1.5 py-0.5 text-xs font-medium rounded ${ACTION_COLORS[log.action] || 'bg-zinc-100 text-zinc-600'}`}>
                          {log.action}
                        </span>
                        {' a '}
                        <span className="font-medium lowercase">{log.entityType}</span>
                      </p>
                      <p className="text-xs text-zinc-500 mt-1 flex items-center gap-2">
                        <Calendar className="w-3 h-3" />
                        {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                        <span className="text-zinc-300 dark:text-zinc-600">|</span>
                        {format(new Date(log.createdAt), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {activity.meta.totalPages > 1 && (
            <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <p className="text-sm text-zinc-500">
                Page {activity.meta.page} of {activity.meta.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => loadActivity(page - 1)}
                  disabled={page <= 1 || isLoading}
                  className="px-3 py-1.5 text-sm border border-zinc-200 dark:border-zinc-700 rounded-lg disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => loadActivity(page + 1)}
                  disabled={page >= activity.meta.totalPages || isLoading}
                  className="px-3 py-1.5 text-sm border border-zinc-200 dark:border-zinc-700 rounded-lg disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
