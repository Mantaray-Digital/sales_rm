// =============================================================================
// Data Types
// =============================================================================

export interface DealsByStage {
  stage: string
  count: number
  value: number
}

export interface ClosingThisMonth {
  count: number
  value: number
}

export interface PipelineMetrics {
  totalValue: number
  weightedValue: number
  dealCount: number
  dealsByStage: DealsByStage[]
  closingThisMonth: ClosingThisMonth
}

export interface PerformanceMetrics {
  winRate: number
  closeRate: number
  revenueTarget: number
  revenueAchieved: number
  revenueProgress: number
  dealsWon: number
  dealsLost: number
  avgDealSize: number
  avgSalesCycle: number
}

export interface DealStage {
  id: string
  name: string
  probability: number
  order: number
}

export interface Deal {
  id: string
  title: string
  value: number
  stage: string
  probability: number
  temperature: 'hot' | 'warm' | 'cold'
  priority: 'high' | 'medium' | 'low'
  closeDate: string
  contact: string
  account: string
  owner: string
  lastActivity: string
  daysInStage: number
}

export interface LinkedTo {
  type: 'deal' | 'contact' | 'account'
  id: string
  name: string
}

export interface Task {
  id: string
  title: string
  description: string
  dueDate: string
  priority: 'high' | 'medium' | 'low'
  status: 'pending' | 'in-progress' | 'completed'
  linkedTo: LinkedTo
  assignee: string
  isOverdue: boolean
}

export interface Activity {
  id: string
  type: 'call' | 'email' | 'meeting' | 'note'
  title: string
  description: string
  timestamp: string
  duration?: number
  outcome?: 'positive' | 'neutral' | 'negative'
  linkedTo: LinkedTo
  contact: string
  user: string
}

export interface AtRiskAlert {
  id: string
  type: 'stalled-deal' | 'at-risk-client' | 'overdue-task'
  severity: 'high' | 'medium' | 'low'
  title: string
  description: string
  linkedTo?: LinkedTo
  daysStalled?: number
  taskCount?: number
  suggestedAction: string
}

export type TimePeriod = 'today' | 'week' | 'month' | 'quarter' | 'custom'

export interface DateRange {
  start: string
  end: string
}

// =============================================================================
// Component Props
// =============================================================================

export interface DashboardProps {
  /** Pipeline metrics including total value, deal counts, and forecasts */
  pipelineMetrics: PipelineMetrics
  /** Performance metrics including win rate, close rate, and targets */
  performanceMetrics: PerformanceMetrics
  /** Available deal stages in the pipeline */
  dealStages: DealStage[]
  /** Active deals in the pipeline */
  deals: Deal[]
  /** Tasks due today and overdue */
  tasks: Task[]
  /** Recent activity feed */
  activities: Activity[]
  /** At-risk alerts requiring attention */
  atRiskAlerts: AtRiskAlert[]
  /** Current time period filter */
  timePeriod?: TimePeriod
  /** Custom date range when timePeriod is 'custom' */
  dateRange?: DateRange
  /** Called when user changes the time period filter */
  onTimePeriodChange?: (period: TimePeriod, dateRange?: DateRange) => void
  /** Called when user wants to view a deal's details */
  onViewDeal?: (dealId: string) => void
  /** Called when user wants to view a task's details */
  onViewTask?: (taskId: string) => void
  /** Called when user wants to view an activity's details */
  onViewActivity?: (activityId: string) => void
  /** Called when user wants to view an at-risk alert's details */
  onViewAlert?: (alertId: string) => void
  /** Called when user wants to complete a task inline */
  onCompleteTask?: (taskId: string) => void
  /** Called when user wants to create a new deal */
  onCreateDeal?: () => void
  /** Called when user wants to create a new contact */
  onCreateContact?: () => void
  /** Called when user wants to create a new task */
  onCreateTask?: () => void
  /** Called when user wants to log a new activity */
  onLogActivity?: () => void
  /** Called when user clicks on pipeline metrics */
  onViewPipeline?: () => void
  /** Called when user clicks on performance metrics */
  onViewAnalytics?: () => void
}
