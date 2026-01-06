'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogActivityModal } from '@/components/sections/activities-tasks/LogActivityModal';
import { createActivity, deleteActivity, Activity } from './actions';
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
  deals: Deal[];
  contacts: Contact[];
}

export function ActivitiesClient({ initialActivities, deals, contacts }: ActivitiesClientProps) {
  const router = useRouter();
  const [activities, setActivities] = useState(initialActivities);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [showSystemActivities, setShowSystemActivities] = useState(true);

  const USER_TYPES = ['CALL', 'EMAIL', 'MEETING', 'NOTE'];

  const filteredActivities = showSystemActivities
    ? activities
    : activities.filter((a) => USER_TYPES.includes(a.type));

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

  const handleDeleteActivity = async (id: string) => {
    if (!confirm('Delete this activity?')) return;
    const result = await deleteActivity(id);
    if (result.success) {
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

          {/* Toggle */}
          <div className="flex gap-2 mt-4">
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
              return (
                <div
                  key={activity.id}
                  className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {activity.subject}
                        </span>
                        {getOutcomeIcon(activity.outcome)}
                      </div>
                      {activity.description && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">
                          {activity.description}
                        </p>
                      )}
                      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">
                        <span>{activity.user.name}</span>
                        <span>{formatDate(activity.occurredAt)}</span>
                        {activity.duration && <span>{activity.duration}m</span>}
                        {activity.contact && (
                          <button
                            onClick={() => router.push(`/contacts?contact=${activity.contact!.id}`)}
                            className="text-orange-600 hover:underline"
                          >
                            {activity.contact.name}
                          </button>
                        )}
                        {activity.deal && (
                          <button
                            onClick={() => router.push(`/pipeline?deal=${activity.deal!.id}`)}
                            className="text-orange-600 hover:underline"
                          >
                            {activity.deal.name}
                          </button>
                        )}
                      </div>
                    </div>
                    {isUserActivity(activity.type) && (
                      <button
                        onClick={() => handleDeleteActivity(activity.id)}
                        className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
    </div>
  );
}
