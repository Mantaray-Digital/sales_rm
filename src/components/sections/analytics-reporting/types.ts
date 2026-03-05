// =============================================================================
// Data Types
// =============================================================================

export interface PipelineMetrics {
  totalValue: number
  weightedValue: number
  dealCount: number
  activeDeals: number
  wonDeals: number
  lostDeals: number
  averageDealSize: number
  totalRevenue: number
  projectedRevenue: number
}

export interface StageMetrics {
  stageId: string
  stageName: string
  probability: number
  dealCount: number
  totalValue: number
  weightedValue: number
  conversionRate: number
}

export interface PerformanceMetrics {
  winRate: number
  lossRate: number
  averageDealSize: number
  averageSalesCycle: number
  conversionRate: number
  activeOpportunities: number
  closedThisMonth: number
  pipelineVelocity: number
  quotaAttainment: number
  trend: {
    winRate: number
    averageDealSize: number
    salesCycle: number
    conversionRate: number
  }
}

export interface RevenueDataPoint {
  month: string
  projected: number
  actual: number
}

export interface TeamMember {
  id: string
  name: string
  quota: number
  revenue: number
  attainment: number
  dealsWon: number
  dealsPending: number
  averageDealSize: number
  winRate: number
  rank: number
}

export interface DealStage {
  id: string
  name: string
  probability: number
}

export type TimePeriod = 'week' | 'month' | 'quarter' | 'year' | 'custom'

// =============================================================================
// Component Props
// =============================================================================

export interface AnalyticsReportingProps {
  /** Aggregated pipeline statistics */
  pipelineMetrics: PipelineMetrics
  /** Breakdown by pipeline stage */
  stageMetrics: StageMetrics[]
  /** Performance KPIs and metrics */
  performanceMetrics: PerformanceMetrics
  /** Historical revenue data (projected vs actual) */
  revenueData: RevenueDataPoint[]
  /** Team member performance statistics */
  teamPerformance: TeamMember[]
  /** Available deal stages */
  dealStages: DealStage[]
  /** Current selected time period */
  timePeriod?: TimePeriod
  /** Called when user changes time period */
  onTimePeriodChange?: (period: TimePeriod, range?: { start: string; end: string }) => void
  /** Called when user wants to export report data */
  onExport?: (format: 'csv' | 'pdf') => void
  /** Called when user clicks on a chart element for drill-down */
  onDrillDown?: (type: string, data: any) => void
  /** Called when user wants to view a team member's details */
  onViewTeamMember?: (id: string) => void
  /** Called when user filters by owner/team */
  onFilterByOwner?: (ownerId: string | null) => void
  /** Called when user filters by deal stage */
  onFilterByStage?: (stageId: string | null) => void
}
