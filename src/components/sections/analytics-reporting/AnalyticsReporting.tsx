import { useState } from 'react'
import type { AnalyticsReportingProps, TimePeriod } from '@/components/sections/analytics-reporting/types'
import {
  TrendingUp,
  TrendingDown,
  Download,
  Calendar,
  Award,
  Target,
  DollarSign,
  Clock,
  BarChart3,
  Users
} from 'lucide-react'

// Typography: Space Grotesk (heading & body), JetBrains Mono (mono)
// Colors: orange (primary), amber (secondary), zinc (neutral)

export function AnalyticsReporting({
  pipelineMetrics,
  stageMetrics,
  performanceMetrics,
  revenueData,
  teamPerformance,
  dealStages,
  timePeriod = 'month',
  onTimePeriodChange,
  onExport,
  onDrillDown,
  onViewTeamMember,
  onFilterByOwner,
  onFilterByStage
}: AnalyticsReportingProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>(timePeriod)

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value)
  }

  // Format month
  const formatMonth = (monthString: string) => {
    const date = new Date(monthString + '-01')
    return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
  }

  // Handle period change
  const handlePeriodChange = (period: TimePeriod) => {
    setSelectedPeriod(period)
    onTimePeriodChange?.(period)
  }

  // Get trend icon
  const getTrendIcon = (value: number) => {
    if (value > 0) return <TrendingUp className="w-4 h-4 text-green-500" />
    if (value < 0) return <TrendingDown className="w-4 h-4 text-red-500" />
    return null
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="p-4 sm:p-6 pl-16 lg:pl-6">
          {/* Title and Actions */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between mb-6">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-50 mb-2 truncate">
                Analytics & Reporting
              </h1>
              <p className="text-zinc-600 dark:text-zinc-400">
                Track performance metrics and revenue forecasts
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => onExport?.('csv')}
                className="flex items-center gap-2 px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-50 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Export CSV
              </button>
              <button
                onClick={() => onExport?.('pdf')}
                className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Export PDF
              </button>
            </div>
          </div>

          {/* Time Period Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <Calendar className="w-4 h-4 text-zinc-500" aria-hidden="true" />
            <div role="tablist" aria-label="Time period" className="flex gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg flex-wrap">
              {(['week', 'month', 'quarter', 'year', 'custom'] as TimePeriod[]).map((period) => {
                const isSelected = selectedPeriod === period;
                return (
                  <button
                    key={period}
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handlePeriodChange(period)}
                    className={`px-3 sm:px-4 py-1.5 text-sm font-medium rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                      isSelected
                        ? 'bg-orange-500 text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
                    }`}
                  >
                    {period.charAt(0).toUpperCase() + period.slice(1)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Pipeline Value */}
          <div className="bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl p-5 text-white">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
            <div className="text-sm font-medium opacity-90 mb-1">Total Pipeline</div>
            <div className="text-3xl font-bold">{formatCurrency(pipelineMetrics.totalValue)}</div>
          </div>

          {/* Weighted Value */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
                <Target className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
            <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Weighted Forecast
            </div>
            <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
              {formatCurrency(pipelineMetrics.weightedValue)}
            </div>
          </div>

          {/* Win Rate */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-950/30 flex items-center justify-center">
                <Award className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              {getTrendIcon(performanceMetrics.trend.winRate)}
            </div>
            <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Win Rate
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                {performanceMetrics.winRate}%
              </div>
              <div className={`text-sm font-medium ${
                performanceMetrics.trend.winRate > 0
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {performanceMetrics.trend.winRate > 0 ? '+' : ''}{performanceMetrics.trend.winRate}%
              </div>
            </div>
          </div>

          {/* Average Deal Size */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-5 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-950/30 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              {getTrendIcon(performanceMetrics.trend.averageDealSize)}
            </div>
            <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Avg Deal Size
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                {formatCurrency(performanceMetrics.averageDealSize)}
              </div>
              <div className={`text-sm font-medium ${
                performanceMetrics.trend.averageDealSize > 0
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {performanceMetrics.trend.averageDealSize > 0 ? '+' : ''}{performanceMetrics.trend.averageDealSize}%
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pipeline Funnel */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Pipeline Funnel</h3>
              <span className="text-sm text-zinc-500">By Stage</span>
            </div>

            <div className="space-y-3">
              {stageMetrics.filter(stage => stage.probability > 0 && stage.probability < 100).map((stage, index) => {
                const maxValue = Math.max(...stageMetrics.map(s => s.totalValue))
                const widthPercent = (stage.totalValue / maxValue) * 100

                return (
                  <div key={stage.stageId}>
                    <div className="flex items-center justify-between mb-2 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-900 dark:text-zinc-50">
                          {stage.stageName}
                        </span>
                        <span className="text-zinc-500">{stage.probability}%</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-zinc-600 dark:text-zinc-400">
                          {stage.dealCount} deals
                        </span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                          {formatCurrency(stage.totalValue)}
                        </span>
                      </div>
                    </div>
                    <div className="relative h-10 bg-zinc-100 dark:bg-zinc-800 rounded-lg overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-orange-500 to-amber-500 rounded-lg flex items-center justify-end px-3"
                        style={{ width: `${widthPercent}%` }}
                      >
                        <span className="text-sm font-bold text-white">
                          {formatCurrency(stage.weightedValue)}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Revenue Trend Chart */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Revenue Trend</h3>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500" />
                  <span className="text-zinc-600 dark:text-zinc-400">Projected</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-zinc-600 dark:text-zinc-400">Actual</span>
                </div>
              </div>
            </div>

            {/* Simple bar chart visualization */}
            <div className="space-y-2">
              {revenueData.slice(-6).map((dataPoint) => {
                const maxValue = Math.max(...revenueData.map(d => Math.max(d.projected, d.actual)))
                const projectedPercent = (dataPoint.projected / maxValue) * 100
                const actualPercent = (dataPoint.actual / maxValue) * 100

                return (
                  <div key={dataPoint.month} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                      <span className="font-medium">{formatMonth(dataPoint.month)}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-orange-600 dark:text-orange-400">
                          {formatCurrency(dataPoint.projected)}
                        </span>
                        {dataPoint.actual > 0 && (
                          <span className="text-green-600 dark:text-green-400">
                            {formatCurrency(dataPoint.actual)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1 h-6">
                      <div
                        className="bg-orange-200 dark:bg-orange-900/30 rounded"
                        style={{ width: `${projectedPercent}%` }}
                      />
                      {dataPoint.actual > 0 && (
                        <div
                          className="bg-green-500 dark:bg-green-600 rounded"
                          style={{ width: `${actualPercent}%` }}
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Performance Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800">
            <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
              Sales Cycle
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {performanceMetrics.averageSalesCycle}
              </div>
              <div className="text-sm text-zinc-500">days</div>
              {getTrendIcon(performanceMetrics.trend.salesCycle)}
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800">
            <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
              Conversion Rate
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {performanceMetrics.conversionRate}%
              </div>
              {getTrendIcon(performanceMetrics.trend.conversionRate)}
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800">
            <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
              Pipeline Velocity
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {formatCurrency(performanceMetrics.pipelineVelocity)}
              </div>
              <div className="text-sm text-zinc-500">/day</div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800">
            <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
              Quota Attainment
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {performanceMetrics.quotaAttainment}%
            </div>
          </div>
        </div>

        {/* Team Performance Leaderboard */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
          <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-orange-500" />
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Team Performance
              </h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Revenue
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Quota
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Attainment
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Deals Won
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Win Rate
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Avg Deal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {teamPerformance.map((member) => (
                  <tr
                    key={member.id}
                    onClick={() => onViewTeamMember?.(member.id)}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                        member.rank === 1
                          ? 'bg-amber-100 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                          : member.rank === 2
                          ? 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                          : member.rank === 3
                          ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}>
                        {member.rank}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-50">
                        {member.name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-50">
                        {formatCurrency(member.revenue)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-zinc-600 dark:text-zinc-400">
                      {formatCurrency(member.quota)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className={`font-bold ${
                          member.attainment >= 100
                            ? 'text-green-600 dark:text-green-400'
                            : member.attainment >= 80
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}>
                          {member.attainment}%
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-zinc-900 dark:text-zinc-50">
                      {member.dealsWon}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-zinc-900 dark:text-zinc-50">
                      {member.winRate}%
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(member.averageDealSize)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
