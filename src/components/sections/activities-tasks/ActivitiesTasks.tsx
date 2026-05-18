import { useState } from 'react'
import type { ActivitiesTasksProps, Activity, Task } from '@/components/sections/activities-tasks/types'
import {
  Search,
  Filter,
  Plus,
  Phone,
  Mail,
  Calendar as CalendarIcon,
  FileText,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  User,
  Building2,
  TrendingUp,
  ChevronRight
} from 'lucide-react'

// Typography: Space Grotesk (heading & body), JetBrains Mono (mono)
// Colors: orange (primary), amber (secondary), zinc (neutral)

export function ActivitiesTasks({
  activities,
  tasks,
  contacts,
  accounts,
  deals,
  activeTab = 'activities',
  onTabChange,
  onLogActivity,
  onViewActivity,
  onDeleteActivity,
  onCreateTask,
  onViewTask,
  onEditTask,
  onDeleteTask,
  onCompleteTask,
  onViewContact,
  onViewAccount,
  onViewDeal
}: ActivitiesTasksProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Get activity icon
  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'call':
        return Phone
      case 'email':
        return Mail
      case 'meeting':
        return CalendarIcon
      case 'note':
        return FileText
    }
  }

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return `Today at ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
    } else if (diffDays === 1) {
      return `Yesterday at ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
    } else if (diffDays < 7) {
      return `${diffDays} days ago`
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    }
  }

  // Format due date
  const formatDueDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = date.getTime() - now.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    return {
      text: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      isOverdue: diffMs < 0,
      isDueSoon: diffMs > 0 && diffDays <= 3
    }
  }

  // Group tasks by status
  const overdueTasks = tasks.filter(t => t.status === 'overdue')
  const pendingTasks = tasks.filter(t => t.status === 'pending')
  const completedTasks = tasks.filter(t => t.status === 'completed')

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="p-4 sm:p-6 pl-16 lg:pl-6">
          {/* Title and Actions */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between mb-6">
            <div className="min-w-0 flex-1">
              <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 mb-2 truncate">
                Activities & Tasks
              </h1>
              <p className="text-zinc-600 dark:text-zinc-400">
                Track interactions and manage follow-ups
              </p>
            </div>
            <div className="flex gap-2 self-start flex-shrink-0">
              {activeTab === 'activities' ? (
                <button
                  onClick={onLogActivity}
                  className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Log Activity
                </button>
              ) : (
                <button
                  onClick={onCreateTask}
                  className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add Task
                </button>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800 mb-6">
            <button
              onClick={() => onTabChange?.('activities')}
              className={`px-4 py-2.5 text-sm font-medium transition-colors relative ${
                activeTab === 'activities'
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              Activities ({activities.length})
              {activeTab === 'activities' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500" />
              )}
            </button>
            <button
              onClick={() => onTabChange?.('tasks')}
              className={`px-4 py-2.5 text-sm font-medium transition-colors relative ${
                activeTab === 'tasks'
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              Tasks ({tasks.length})
              {activeTab === 'tasks' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500" />
              )}
            </button>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                type="text"
                placeholder={`Search ${activeTab}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-50 rounded-lg font-medium transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 max-w-4xl mx-auto">
        {/* Activities Tab */}
        {activeTab === 'activities' && (
          <div className="space-y-1">
            {activities.map((activity) => {
              const Icon = getActivityIcon(activity.type)

              return (
                <div
                  key={activity.id}
                  onClick={() => onViewActivity?.(activity.id)}
                  className="group bg-white dark:bg-zinc-900 rounded-xl p-5 border border-zinc-200 dark:border-zinc-800 hover:border-orange-300 dark:hover:border-orange-700 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="flex gap-4">
                    {/* Icon */}
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
                        <Icon className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      {/* Title and Chevron */}
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                          {activity.title}
                        </h3>
                        <ChevronRight className="w-5 h-5 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-2" />
                      </div>

                      {/* Description */}
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 line-clamp-2">
                        {activity.description}
                      </p>

                      {/* Metadata */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-500">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDate(activity.timestamp)}
                        </span>
                        {activity.duration && (
                          <span>{activity.duration} min</span>
                        )}
                        {activity.outcome && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              activity.outcome === 'positive'
                                ? 'bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                                : activity.outcome === 'negative'
                                ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                            }`}
                          >
                            {activity.outcome}
                          </span>
                        )}
                      </div>

                      {/* Linked Records */}
                      <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
                        {activity.contactName && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              activity.contactId && onViewContact?.(activity.contactId)
                            }}
                            className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                          >
                            <User className="w-3.5 h-3.5" />
                            {activity.contactName}
                          </button>
                        )}
                        {activity.accountName && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              activity.accountId && onViewAccount?.(activity.accountId)
                            }}
                            className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                          >
                            <Building2 className="w-3.5 h-3.5" />
                            {activity.accountName}
                          </button>
                        )}
                        {activity.dealTitle && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              activity.dealId && onViewDeal?.(activity.dealId)
                            }}
                            className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            {activity.dealTitle}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}

            {activities.length === 0 && (
              <div className="text-center py-16 text-zinc-500">
                No activities logged yet
              </div>
            )}
          </div>
        )}

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="space-y-6">
            {/* Overdue Tasks */}
            {overdueTasks.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <h3 className="text-sm font-bold text-red-600 dark:text-red-400 uppercase tracking-wide">
                    Overdue ({overdueTasks.length})
                  </h3>
                </div>
                <div className="space-y-1">
                  {overdueTasks.map((task) => {
                    const dueInfo = formatDueDate(task.dueDate)
                    return (
                      <div
                        key={task.id}
                        className="group bg-white dark:bg-zinc-900 rounded-xl p-4 border-2 border-red-200 dark:border-red-900/50 hover:border-red-300 dark:hover:border-red-800 transition-all"
                      >
                        <div className="flex gap-4">
                          {/* Checkbox */}
                          <button
                            onClick={() => onCompleteTask?.(task.id)}
                            className="flex-shrink-0 mt-0.5"
                          >
                            <Circle className="w-5 h-5 text-red-500 hover:text-orange-500 transition-colors" />
                          </button>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <h4 className="font-semibold text-zinc-900 dark:text-zinc-50">
                                {task.title}
                              </h4>
                              <span className={`flex-shrink-0 ml-3 px-2.5 py-1 text-xs font-bold rounded-full ${
                                task.priority === 'high'
                                  ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                                  : task.priority === 'medium'
                                  ? 'bg-amber-100 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                              }`}>
                                {task.priority}
                              </span>
                            </div>

                            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
                              {task.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-500">
                              <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium">
                                <Clock className="w-3.5 h-3.5" />
                                Due {dueInfo.text}
                              </span>
                              <span>Assigned to {task.assignee}</span>
                            </div>

                            {/* Linked Records */}
                            {(task.contactName || task.accountName || task.dealTitle) && (
                              <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
                                {task.contactName && (
                                  <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                                    <User className="w-3.5 h-3.5" />
                                    {task.contactName}
                                  </span>
                                )}
                                {task.accountName && (
                                  <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                                    <Building2 className="w-3.5 h-3.5" />
                                    {task.accountName}
                                  </span>
                                )}
                                {task.dealTitle && (
                                  <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                                    <TrendingUp className="w-3.5 h-3.5" />
                                    {task.dealTitle}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Pending Tasks */}
            {pendingTasks.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wide mb-3">
                  Upcoming ({pendingTasks.length})
                </h3>
                <div className="space-y-1">
                  {pendingTasks.map((task) => {
                    const dueInfo = formatDueDate(task.dueDate)
                    return (
                      <div
                        key={task.id}
                        className="group bg-white dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 hover:border-orange-300 dark:hover:border-orange-700 hover:shadow-md transition-all"
                      >
                        <div className="flex gap-4">
                          {/* Checkbox */}
                          <button
                            onClick={() => onCompleteTask?.(task.id)}
                            className="flex-shrink-0 mt-0.5"
                          >
                            <Circle className="w-5 h-5 text-zinc-400 hover:text-orange-500 transition-colors" />
                          </button>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <h4 className="font-semibold text-zinc-900 dark:text-zinc-50">
                                {task.title}
                              </h4>
                              <span className={`flex-shrink-0 ml-3 px-2.5 py-1 text-xs font-bold rounded-full ${
                                task.priority === 'high'
                                  ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                                  : task.priority === 'medium'
                                  ? 'bg-amber-100 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                              }`}>
                                {task.priority}
                              </span>
                            </div>

                            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
                              {task.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-500">
                              <span className={`flex items-center gap-1.5 ${
                                dueInfo.isDueSoon ? 'text-amber-600 dark:text-amber-400 font-medium' : ''
                              }`}>
                                <Clock className="w-3.5 h-3.5" />
                                Due {dueInfo.text}
                              </span>
                              <span>Assigned to {task.assignee}</span>
                            </div>

                            {/* Linked Records */}
                            {(task.contactName || task.accountName || task.dealTitle) && (
                              <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
                                {task.contactName && (
                                  <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                                    <User className="w-3.5 h-3.5" />
                                    {task.contactName}
                                  </span>
                                )}
                                {task.accountName && (
                                  <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                                    <Building2 className="w-3.5 h-3.5" />
                                    {task.accountName}
                                  </span>
                                )}
                                {task.dealTitle && (
                                  <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                                    <TrendingUp className="w-3.5 h-3.5" />
                                    {task.dealTitle}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Completed Tasks */}
            {completedTasks.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wide mb-3">
                  Completed ({completedTasks.length})
                </h3>
                <div className="space-y-1">
                  {completedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 opacity-60"
                    >
                      <div className="flex gap-4">
                        {/* Checkbox */}
                        <div className="flex-shrink-0 mt-0.5">
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-zinc-600 dark:text-zinc-400 line-through mb-1">
                            {task.title}
                          </h4>
                          <div className="text-sm text-zinc-500">
                            Completed {task.completedAt && formatDate(task.completedAt)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tasks.length === 0 && (
              <div className="text-center py-16 text-zinc-500">
                No tasks created yet
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
