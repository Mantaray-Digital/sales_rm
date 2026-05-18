'use client';

import type { DashboardProps } from '@/components/sections/dashboard/types'
import {
  TrendingUp,
  Target,
  DollarSign,
  AlertTriangle,
  CheckSquare,
  Plus,
  Calendar,
  Phone,
  Mail,
  MessageSquare,
  Users,
  Briefcase,
  Activity
} from 'lucide-react'

export function Dashboard({
  pipelineMetrics,
  performanceMetrics,
  deals,
  tasks,
  activities,
  atRiskAlerts,
  timePeriod = 'month',
  onTimePeriodChange,
  onViewDeal,
  onViewTask,
  onViewActivity,
  onViewAlert,
  onCompleteTask,
  onCreateDeal,
  onCreateContact,
  onCreateTask,
  onLogActivity,
  onViewPipeline,
  onViewAnalytics,
}: DashboardProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const diffTime = date.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Tomorrow'
    if (diffDays === -1) return 'Yesterday'
    if (diffDays < 0) return `${Math.abs(diffDays)}d overdue`
    return `in ${diffDays}d`
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'call': return <Phone className="w-4 h-4" />
      case 'email': return <Mail className="w-4 h-4" />
      case 'meeting': return <Users className="w-4 h-4" />
      case 'note': return <MessageSquare className="w-4 h-4" />
      default: return <Activity className="w-4 h-4" />
    }
  }

  const getTemperatureColor = (temp: string) => {
    switch (temp) {
      case 'hot': return 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-900'
      case 'warm': return 'bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900'
      case 'cold': return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
      default: return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header with filters and quick actions */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 pl-16 lg:pl-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 truncate">
                Dashboard
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
                Welcome back! Here&apos;s what&apos;s happening today.
              </p>
            </div>

            {/* Quick actions */}
            <div className="flex items-center gap-2 flex-wrap lg:flex-nowrap">
              <button
                onClick={onCreateDeal}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Deal
              </button>
              <button
                onClick={onCreateContact}
                className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Contact
              </button>
              <button
                onClick={onCreateTask}
                className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Task
              </button>
              <button
                onClick={onLogActivity}
                className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Activity
              </button>
            </div>
          </div>

          {/* Time period filters */}
          <div
            role="tablist"
            aria-label="Time period filter"
            className="flex items-center gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {['today', 'week', 'month', 'quarter'].map((period) => {
              const isSelected = timePeriod === period;
              return (
                <button
                  key={period}
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onTimePeriodChange?.(period as 'today' | 'week' | 'month' | 'quarter')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors flex-shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${
                    isSelected
                      ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                  }`}
                >
                  {period === 'today' ? 'Today' :
                   period === 'week' ? 'This Week' :
                   period === 'month' ? 'This Month' :
                   'This Quarter'}
                </button>
              );
            })}
            <button
              role="tab"
              aria-selected={timePeriod === 'custom'}
              onClick={() => onTimePeriodChange?.('custom')}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 flex-shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${
                timePeriod === 'custom'
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              Custom Range
            </button>
          </div>
        </div>
      </div>

      {/* Bento grid layout */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Pipeline value - Large hero card */}
          <div
            onClick={onViewPipeline}
            className="lg:col-span-5 bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl p-6 text-white cursor-pointer hover:shadow-xl transition-shadow group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="p-2 bg-white/20 rounded-lg">
                <DollarSign className="w-6 h-6" />
              </div>
              <TrendingUp className="w-5 h-5 opacity-60 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="mb-2">
              <div className="text-sm font-medium opacity-90 mb-1">Total Pipeline</div>
              <div className="text-4xl font-bold tracking-tight">
                {formatCurrency(pipelineMetrics.totalValue)}
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div>
                <div className="opacity-75">Weighted</div>
                <div className="font-semibold">{formatCurrency(pipelineMetrics.weightedValue)}</div>
              </div>
              <div className="h-8 w-px bg-white/20" />
              <div>
                <div className="opacity-75">Deals</div>
                <div className="font-semibold">{pipelineMetrics.dealCount}</div>
              </div>
            </div>
          </div>

          {/* Win rate */}
          <div
            onClick={onViewAnalytics}
            className="lg:col-span-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 cursor-pointer hover:border-orange-300 dark:hover:border-orange-700 transition-colors group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="p-2 bg-orange-100 dark:bg-orange-950/30 rounded-lg">
                <Target className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-1">
              {performanceMetrics.winRate}%
            </div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">Win Rate</div>
            <div className="mt-3 text-xs text-zinc-500 dark:text-zinc-500">
              {performanceMetrics.dealsWon} won / {performanceMetrics.dealsLost} lost
            </div>
          </div>

          {/* Revenue progress */}
          <div
            onClick={onViewAnalytics}
            className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 cursor-pointer hover:border-orange-300 dark:hover:border-orange-700 transition-colors"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm text-zinc-600 dark:text-zinc-400 mb-1">Revenue Target</div>
                <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(performanceMetrics.revenueAchieved)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {performanceMetrics.revenueProgress}%
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-500">
                  of {formatCurrency(performanceMetrics.revenueTarget)}
                </div>
              </div>
            </div>
            <div className="h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${performanceMetrics.revenueProgress}%` }}
              />
            </div>
          </div>

          {/* Tasks - Tall card */}
          <div className="lg:col-span-4 lg:row-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Tasks
              </h2>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 text-xs font-semibold rounded-full">
                  {tasks.filter(t => t.isOverdue).length} overdue
                </span>
              </div>
            </div>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {tasks.slice(0, 6).map((task) => (
                <div
                  key={task.id}
                  onClick={() => onViewTask?.(task.id)}
                  className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:border-orange-300 dark:hover:border-orange-700 transition-colors cursor-pointer group"
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onCompleteTask?.(task.id)
                      }}
                      className="mt-0.5 w-4 h-4 border-2 border-zinc-300 dark:border-zinc-600 rounded hover:border-orange-500 dark:hover:border-orange-500 transition-colors flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">
                        {task.title}
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400 mb-2">
                        {task.linkedTo?.name ?? "Unlinked"}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          task.isOverdue
                            ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                            : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                        }`}>
                          {formatDate(task.dueDate)}
                        </span>
                        {task.priority === 'high' && (
                          <span className="text-xs px-2 py-0.5 bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 rounded-full font-medium">
                            High
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pipeline by stage */}
          <div
            onClick={onViewPipeline}
            className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 cursor-pointer hover:border-orange-300 dark:hover:border-orange-700 transition-colors"
          >
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
              Pipeline by Stage
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {pipelineMetrics.dealsByStage.map((stage, index) => (
                <div key={`stage-${index}-${stage.stage}`} className="relative">
                  <div className="mb-2">
                    <div className="text-sm text-zinc-600 dark:text-zinc-400 mb-1">
                      {stage.stage}
                    </div>
                    <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                      {stage.count}
                    </div>
                    <div className="text-sm text-zinc-600 dark:text-zinc-400">
                      {formatCurrency(stage.value)}
                    </div>
                  </div>
                  <div className="h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        index === 0 ? 'bg-orange-200 dark:bg-orange-900' :
                        index === 1 ? 'bg-orange-300 dark:bg-orange-800' :
                        index === 2 ? 'bg-orange-400 dark:bg-orange-700' :
                        'bg-orange-500 dark:bg-orange-600'
                      }`}
                      style={{ width: `${(stage.count / pipelineMetrics.dealCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* At-risk alerts - Wide card */}
          <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Needs Attention
              </h2>
              <span className="px-2 py-1 bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 text-xs font-semibold rounded-full">
                {atRiskAlerts.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {atRiskAlerts.map((alert) => (
                <div
                  key={alert.id}
                  onClick={() => onViewAlert?.(alert.id)}
                  className="p-4 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900 rounded-xl cursor-pointer hover:bg-orange-100 dark:hover:bg-orange-950/30 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      alert.severity === 'high'
                        ? 'bg-orange-200 dark:bg-orange-900 text-orange-700 dark:text-orange-300'
                        : 'bg-amber-200 dark:bg-amber-900 text-amber-700 dark:text-amber-300'
                    }`}>
                      {alert.type.replace('-', ' ')}
                    </div>
                  </div>
                  <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">
                    {alert.title}
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400 mb-2">
                    {alert.description}
                  </div>
                  <div className="text-xs text-orange-600 dark:text-orange-400 font-medium">
                    → {alert.suggestedAction}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent activity */}
          <div className="lg:col-span-4 lg:row-span-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
              Recent Activity
            </h2>
            <div className="space-y-3">
              {activities.slice(0, 5).map((activity) => (
                <div
                  key={activity.id}
                  onClick={() => onViewActivity?.(activity.id)}
                  className="flex items-start gap-3 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800 -mx-2 px-2 py-2 rounded-lg transition-colors"
                >
                  <div className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-zinc-600 dark:text-zinc-400">
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-0.5">
                      {activity.title}
                    </div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {activity.contact} • {activity.linkedTo?.name ?? "Unknown"}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-500">
                      {new Date(activity.timestamp).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hot deals */}
          <div className="lg:col-span-12 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Hot Deals
              </h2>
              <button
                onClick={onViewPipeline}
                className="text-sm text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 font-medium"
              >
                View all →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {deals.filter(d => d.temperature === 'hot' || d.priority === 'high').slice(0, 4).map((deal) => (
                <div
                  key={deal.id}
                  onClick={() => onViewDeal?.(deal.id)}
                  className="p-4 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:border-orange-300 dark:hover:border-orange-700 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full border ${getTemperatureColor(deal.temperature)}`}>
                      {deal.temperature}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-500">
                      {formatDate(deal.closeDate)}
                    </span>
                  </div>
                  <div className="mb-2">
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                      {deal.title}
                    </div>
                    <div className="text-sm text-zinc-600 dark:text-zinc-400">
                      {deal.account}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-lg font-bold text-orange-600 dark:text-orange-400">
                      {formatCurrency(deal.value)}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-500">
                      {deal.stage}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
