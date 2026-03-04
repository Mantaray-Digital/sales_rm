// =============================================================================
// Data Types
// =============================================================================

export interface DealStage {
  id: string
  name: string
  probability: number
  order: number
  color?: string
  isDefault?: boolean
}

export interface Deal {
  id: string
  title: string
  name?: string // API field name
  value: number
  stageId: string
  probability: number
  weightedValue: number
  contactId: string
  contactName: string
  accountId: string
  accountName: string
  owner: string
  tags: string[]
  expectedCloseDate: string
  nextActivity: string | null
  lastContactedAt: string
  createdAt: string
  lostReason?: string
  wonReason?: string
}

export interface Contact {
  id: string
  name: string
  email: string
  company: string
}

export interface Account {
  id: string
  name: string
  industry: string
}

export type ActivityType =
  | 'CALL'
  | 'EMAIL'
  | 'MEETING'
  | 'NOTE'
  | 'STAGE_CHANGE'
  | 'VALUE_CHANGE'
  | 'DEAL_WON'
  | 'DEAL_LOST'
  | 'DEAL_CREATED'
  | 'DEAL_REOPENED'
  | 'STATUS_CHANGE'
  | 'LEAD_CREATED'
  | 'LEAD_SNOOZED'
  | 'LEAD_LOST'
  | 'LEAD_CONVERTED_TO_CONTACT'
  | 'LEAD_CONVERTED_TO_DEAL'
  | 'TASK_CREATED'
  | 'BULK_IMPORT'

export interface Activity {
  id: string
  type: ActivityType
  title?: string
  subject?: string
  description: string
  timestamp?: string
  occurredAt?: string
  createdAt?: string
  duration?: number
  outcome?: 'positive' | 'neutral' | 'negative' | 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE'
  dealId?: string
  editedAt?: string
  deletedAt?: string
  user?: {
    id: string
    name: string
    avatarUrl?: string
  }
}

export interface Task {
  id: string
  title: string
  description: string
  dueDate: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'completed' | 'overdue'
  dealId: string
  assignee: string
}

export interface Tag {
  id: string
  name: string
  color: string
}

export interface Reason {
  id: string
  name: string
  category?: string
}

export interface PipelineMetrics {
  totalValue: number
  weightedValue: number
  dealCount: number
  activeDeals: number
  wonDeals: number
  lostDeals: number
  winRate: number
}

// =============================================================================
// Component Props
// =============================================================================

export interface PipelineDealsProps {
  /** List of pipeline stages */
  dealStages: DealStage[]
  /** List of deals to display */
  deals: Deal[]
  /** List of contacts associated with deals */
  contacts: Contact[]
  /** List of accounts associated with deals */
  accounts: Account[]
  /** Activity history for deals */
  activities: Activity[]
  /** Tasks associated with deals */
  tasks: Task[]
  /** Available tags for filtering and labeling */
  tags: Tag[]
  /** Pipeline metrics summary */
  pipelineMetrics: PipelineMetrics
  /** ID of deal to show in detail drawer */
  detailDrawerId?: string | null
  /** Selected deal IDs for bulk actions */
  selectedIds?: string[]
  /** Called when user wants to view a deal's details */
  onViewDeal?: (id: string) => void
  /** Called when user closes the detail drawer */
  onCloseDrawer?: () => void
  /** Called when user wants to create a new deal */
  onCreateDeal?: () => void
  /** Called when user wants to edit a deal */
  onEditDeal?: (id: string, updates: Partial<Deal>) => void
  /** Called when user wants to delete a deal */
  onDeleteDeal?: (id: string) => void
  /** Called when user moves a deal to a different stage */
  onMoveDeal?: (dealId: string, newStageId: string) => void
  /** Called when user wants to close a deal (won/lost) */
  onCloseDeal?: (dealId: string) => void
  /** Called when user performs bulk delete on selected deals */
  onBulkDelete?: (ids: string[]) => void
  /** Called when user performs bulk tag assignment on selected deals */
  onBulkTag?: (ids: string[], tagId: string) => void
  /** Called when user performs bulk owner assignment on selected deals */
  onBulkAssignOwner?: (ids: string[], owner: string) => void
  /** Called when user completes a task */
  onCompleteTask?: (taskId: string) => void
  /** Called when user logs a new activity */
  onLogActivity?: (data: {
    type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
    subject: string;
    description?: string;
    outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    duration?: number;
    occurredAt?: string;
    dealId?: string;
    contactId?: string;
  }) => Promise<{ success: boolean; error?: string }>
  /** Called when user wants to reopen a closed deal */
  onReopenDeal?: (dealId: string, stageId?: string) => void
  /** Whether user is admin (can manage stages) */
  isAdmin?: boolean
  /** Called when admin wants to manage pipeline stages */
  onManageStages?: () => void
  /** Called when admin wants to manage deal reasons */
  onManageReasons?: () => void
}
