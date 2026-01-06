'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogActivityModal } from '@/components/sections/activities-tasks/LogActivityModal';
import { EditActivityModal } from '@/components/sections/activities-tasks/EditActivityModal';
import { createActivity, updateActivity, deleteActivity, getDeletedActivities, Activity } from './actions';
import {
  Plus,
  Phone,
  Mail,
  Calendar,
  FileText,
  GitCommit,
  TrendingUp,
  Trophy,
  XCircle,
  RotateCcw,
  ThumbsUp,
  Minus,
  ThumbsDown,
  Trash2,
  Pencil,
  Filter,
  X,
  ChevronDown,
  History,
} from 'lucide-react';

interface Deal {
  id: string;
  name: string;
}

interface Contact {
  id: string;
  name: string;
}

interface ActivitiesClientProps {
  initialActivities: Activity[];
  initialDeletedActivities: Activity[];
  deals: Deal[];
  contacts: Contact[];
}

type ViewTab = 'active' | 'deleted';

export function ActivitiesClient({ initialActivities, initialDeletedActivities, deals, contacts }: ActivitiesClientProps) {
  const router = useRouter();
  const [activities, setActivities] = useState(initialActivities);
  const [deletedActivities, setDeletedActivities] = useState(initialDeletedActivities);
  const [activeTab, setActiveTab] = useState<ViewTab>('active');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [showSystemActivities, setShowSystemActivities] = useState(true);

  // Advanced filters
  const [showFilters, setShowFilters] = useState(false);
  const [filterType, setFilterType] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');

  const USER_TYPES = ['CALL', 'EMAIL', 'MEETING', 'NOTE'];

  // Get the base activities list based on active tab
  const baseActivities = activeTab === 'deleted' ? deletedActivities : activities;

  // Apply all filters
  const filteredActivities = baseActivities.filter((activity) => {
    // System/User filter (only for active tab)
    if (activeTab === 'active' && !showSystemActivities && !USER_TYPES.includes(activity.type)) {
      return false;
    }

    // Type filter
    if (filterType && activity.type !== filterType) {
      return false;
    }

    // Date from filter
    if (filterDateFrom) {
      const activityDate = new Date(activity.occurredAt);
      const fromDate = new Date(filterDateFrom);
      if (activityDate < fromDate) {
        return false;
      }
    }

    // Date to filter
    if (filterDateTo) {
      const activityDate = new Date(activity.occurredAt);
      const toDate = new Date(filterDateTo);
      toDate.setHours(23, 59, 59, 999); // End of day
      if (activityDate > toDate) {
        return false;
      }
    }

    return true;
  });

  const hasActiveFilters = filterType || filterDateFrom || filterDateTo;

  const clearFilters = () => {
    setFilterType('');
    setFilterDateFrom('');
    setFilterDateTo('');
  };

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'CALL':
        return Phone;
      case 'EMAIL':
        return Mail;
      case 'MEETING':
        return Calendar;
      case 'NOTE':
        return FileText;
      case 'STAGE_CHANGE':
        return GitCommit;
      case 'VALUE_CHANGE':
        return TrendingUp;
      case 'DEAL_WON':
        return Trophy;
      case 'DEAL_LOST':
        return XCircle;
      case 'DEAL_CREATED':
        return Plus;
      case 'DEAL_REOPENED':
        return RotateCcw;
      default:
        return FileText;
    }
  };

  const getOutcomeIcon = (outcome?: string) => {
    switch (outcome) {
      case 'POSITIVE':
        return <ThumbsUp className="w-3.5 h-3.5 text-green-600" />;
      case 'NEGATIVE':
        return <ThumbsDown className="w-3.5 h-3.5 text-red-600" />;
      case 'NEUTRAL':
        return <Minus className="w-3.5 h-3.5 text-zinc-500" />;
      default:
        return null;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleLogActivity = async (data: Parameters<typeof createActivity>[0]) => {
    const result = await createActivity(data);
    if (result.success && result.data) {
      setActivities((prev) => [result.data!, ...prev]);
    }
    return result;
  };

  const handleEditActivity = (activity: Activity) => {
    if (!USER_TYPES.includes(activity.type)) return;
    setEditingActivity(activity as Activity & { type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE' });
    setIsEditModalOpen(true);
  };

  const handleUpdateActivity = async (
    id: string,
    data: Parameters<typeof updateActivity>[1]
  ) => {
    const result = await updateActivity(id, data);
    if (result.success && result.data) {
      setActivities((prev) =>
        prev.map((a) => (a.id === id ? result.data! : a))
      );
    }
    return result;
  };

  const handleDeleteActivity = async (id: string) => {
    if (!confirm('Delete this activity?')) return;
    const result = await deleteActivity(id);
    if (result.success) {
      // Move to deleted activities list
      const deletedActivity = activities.find((a) => a.id === id);
      if (deletedActivity) {
        setDeletedActivities((prev) => [{ ...deletedActivity, deletedAt: new Date().toISOString() }, ...prev]);
      }
      setActivities((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const isUserActivity = (type: string) => USER_TYPES.includes(type);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Activities</h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Track all interactions and updates
              </p>
            </div>
            <button
              onClick={() => setIsLogModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Log Activity
            </button>
          </div>

          {/* Main Tabs: Active / Deleted */}
          <div className="flex items-center gap-6 mt-4 border-b border-zinc-200 dark:border-zinc-800">
            <button
              onClick={() => setActiveTab('active')}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'active'
                  ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                  : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setActiveTab('deleted')}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'deleted'
                  ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                  : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
              }`}
            >
              <History className="w-4 h-4" />
              Deleted
              {deletedActivities.length > 0 && (
                <span className="px-1.5 py-0.5 text-xs rounded-full bg-zinc-200 dark:bg-zinc-700">
                  {deletedActivities.length}
                </span>
              )}
            </button>
          </div>

          {/* Toggle and Filters (only for active tab) */}
          {activeTab === 'active' && (
            <>
              <div className="flex items-center gap-4 mt-4">
            <div className="flex gap-2">
              <button
                onClick={() => setShowSystemActivities(true)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  showSystemActivities
                    ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                All Activities
              </button>
              <button
                onClick={() => setShowSystemActivities(false)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  !showSystemActivities
                    ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                User Activities
              </button>
            </div>

            <div className="h-6 w-px bg-zinc-300 dark:bg-zinc-700" />

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                showFilters || hasActiveFilters
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-orange-500" />
              )}
              <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                <X className="w-3 h-3" />
                Clear filters
              </button>
            )}
          </div>

          {/* Filter Bar */}
          {showFilters && (
            <div className="flex flex-wrap items-center gap-4 mt-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
              {/* Type Filter */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Type
                </label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">All types</option>
                  <option value="CALL">Call</option>
                  <option value="EMAIL">Email</option>
                  <option value="MEETING">Meeting</option>
                  <option value="NOTE">Note</option>
                  {showSystemActivities && (
                    <>
                      <option value="DEAL_CREATED">Deal Created</option>
                      <option value="STAGE_CHANGE">Stage Change</option>
                      <option value="VALUE_CHANGE">Value Change</option>
                      <option value="DEAL_WON">Deal Won</option>
                      <option value="DEAL_LOST">Deal Lost</option>
                      <option value="DEAL_REOPENED">Deal Reopened</option>
                    </>
                  )}
                </select>
              </div>

              {/* Date From */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  From
                </label>
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={(e) => setFilterDateFrom(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Date To */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  To
                </label>
                <input
                  type="date"
                  value={filterDateTo}
                  onChange={(e) => setFilterDateTo(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Activity Feed */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {filteredActivities.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 mx-auto text-zinc-400 mb-4" />
            <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">
              No activities yet
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400 mb-4">
              Start by logging your first activity
            </p>
            <button
              onClick={() => setIsLogModalOpen(true)}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
            >
              Log Activity
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredActivities.map((activity) => {
              const Icon = getActivityIcon(activity.type);
              const isDeleted = activeTab === 'deleted';
              return (
                <div
                  key={activity.id}
                  className={`rounded-lg border p-4 ${
                    isDeleted
                      ? 'bg-zinc-100 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 opacity-60'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isDeleted
                        ? 'bg-zinc-200 dark:bg-zinc-700'
                        : 'bg-zinc-100 dark:bg-zinc-800'
                    }`}>
                      <Icon className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`font-medium ${
                          isDeleted
                            ? 'text-zinc-500 dark:text-zinc-400 line-through'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}>
                          {activity.subject}
                        </span>
                        {getOutcomeIcon(activity.outcome)}
                        {activity.editedAt && !isDeleted && (
                          <span className="text-xs text-zinc-400 italic">
                            (edited)
                          </span>
                        )}
                        {isDeleted && (
                          <span className="text-xs px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400">
                            Deleted
                          </span>
                        )}
                      </div>
                      {activity.description && (
                        <p className={`text-sm mb-2 ${
                          isDeleted
                            ? 'text-zinc-400 dark:text-zinc-500'
                            : 'text-zinc-600 dark:text-zinc-400'
                        }`}>
                          {activity.description}
                        </p>
                      )}
                      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">
                        <span>{activity.user.name}</span>
                        <span>{formatDate(activity.occurredAt)}</span>
                        {activity.duration && <span>{activity.duration}m</span>}
                        {activity.deletedAt && (
                          <span className="text-red-500">
                            Deleted {formatDate(activity.deletedAt)}
                          </span>
                        )}
                        {!isDeleted && activity.contact && (
                          <button
                            onClick={() => router.push(`/contacts?contact=${activity.contact!.id}`)}
                            className="text-orange-600 hover:underline"
                          >
                            {activity.contact.name}
                          </button>
                        )}
                        {!isDeleted && activity.deal && (
                          <button
                            onClick={() => router.push(`/pipeline?deal=${activity.deal!.id}`)}
                            className="text-orange-600 hover:underline"
                          >
                            {activity.deal.name}
                          </button>
                        )}
                      </div>
                    </div>
                    {!isDeleted && isUserActivity(activity.type) && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleEditActivity(activity)}
                          className="p-2 text-zinc-400 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/30 rounded-lg transition-colors"
                          title="Edit activity"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteActivity(activity.id)}
                          className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                          title="Delete activity"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <LogActivityModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        onSubmit={handleLogActivity}
        deals={deals}
        contacts={contacts}
      />

      <EditActivityModal
        isOpen={isEditModalOpen}
        activity={editingActivity as { id: string; type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE'; subject: string; description?: string; outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE'; duration?: number; occurredAt: string } | null}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingActivity(null);
        }}
        onSubmit={handleUpdateActivity}
      />
    </div>
  );
}
