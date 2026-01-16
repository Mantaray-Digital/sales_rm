export interface DealsByStage {
  stage: string;
  count: number;
  value: number;
}

export interface ClosingThisMonth {
  count: number;
  value: number;
}

export interface PipelineMetrics {
  totalValue: number;
  weightedValue: number;
  dealCount: number;
  dealsByStage: DealsByStage[];
  closingThisMonth: ClosingThisMonth;
}

export interface PerformanceMetrics {
  winRate: number;
  closeRate: number;
  revenueTarget: number;
  revenueAchieved: number;
  revenueProgress: number;
  dealsWon: number;
  dealsLost: number;
  avgDealSize: number;
  avgSalesCycle: number;
}

export interface DealStageDto {
  id: string;
  name: string;
  probability: number;
  order: number;
}

export interface LinkedTo {
  type: 'deal' | 'contact' | 'account';
  id: string;
  name: string;
}

export interface DealDto {
  id: string;
  title: string;
  value: number;
  stage: string;
  probability: number;
  temperature: 'hot' | 'warm' | 'cold';
  priority: 'high' | 'medium' | 'low';
  closeDate: string;
  contact: string;
  account: string;
  owner: string;
  lastActivity: string;
  daysInStage: number;
}

export interface TaskDto {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'in-progress' | 'completed';
  linkedTo: LinkedTo;
  assignee: string;
  isOverdue: boolean;
}

export interface ActivityDto {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'note';
  title: string;
  description: string;
  timestamp: string;
  duration?: number;
  outcome?: 'positive' | 'neutral' | 'negative';
  linkedTo: LinkedTo;
  contact: string;
  user: string;
}

export interface AtRiskAlertDto {
  id: string;
  type: 'stalled-deal' | 'at-risk-client' | 'overdue-task';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  linkedTo?: LinkedTo;
  daysStalled?: number;
  taskCount?: number;
  suggestedAction: string;
}

export class DashboardStatsDto {
  pipelineMetrics: PipelineMetrics;
  performanceMetrics: PerformanceMetrics;
  dealStages: DealStageDto[];
  deals: DealDto[];
  tasks: TaskDto[];
  activities: ActivityDto[];
  atRiskAlerts: AtRiskAlertDto[];
}
