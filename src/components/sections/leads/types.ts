// =============================================================================
// Data Types
// =============================================================================

export interface LeadStage {
  id: string
  name: string
  order: number
  color?: string
  isDefault?: boolean
  isConvertible: boolean
  _count?: {
    leads: number
  }
}

export type LostReason = 
  | 'NOT_SUITABLE'
  | 'BAD_TIMING'
  | 'COMPETITOR'
  | 'BUDGET'
  | 'NO_RESPONSE'
  | 'NOT_INTERESTED'
  | 'DUPLICATE'
  | 'INVALID_CONTACT'
  | 'OTHER'

export type CallOutcome =
  | 'CONNECTED'
  | 'VOICEMAIL'
  | 'NO_ANSWER'
  | 'BUSY'
  | 'WRONG_NUMBER'
  | 'CALLBACK_REQUESTED'

export interface Lead {
  id: string
  firstName: string | null
  lastName: string | null
  email: string | null
  phone: string | null
  company: string | null
  jobTitle: string | null
  website: string | null
  stageId: string
  listId?: string | null
  ownerId: string | null
  leadSourceId: string | null
  formId: string | null
  score: number
  status: 'ACTIVE' | 'CONVERTED' | 'LOST'
  temperature: 'HOT' | 'WARM' | 'COLD'
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  notes: string | null
  customFields: any
  tags: LeadTag[]
  owner?: {
    id: string
    name: string
    avatarUrl?: string
  }
  leadSource?: {
    id: string
    name: string
  }
  form?: {
    id: string
    name: string
  }
  stage?: LeadStage
  createdAt: string
  updatedAt: string
  convertedAt: string | null
  convertedToContactId: string | null
  convertedToDealId: string | null
  lostReason?: LostReason | null
  lostReasonOther?: string | null
  lostAt?: string | null
  snoozeUntil?: string | null
  snoozeReason?: string | null
  daysInStage?: number
}

export interface LeadTag {
  id: string
  name: string
  color: string
}

export interface LeadSource {
  id: string
  name: string
  type: string
}

export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'LOST'
export type Temperature = 'HOT' | 'WARM' | 'COLD'
export type Priority = 'HIGH' | 'MEDIUM' | 'LOW'

export type LeadActivityType =
  | 'CALL'
  | 'EMAIL'
  | 'MEETING'
  | 'NOTE'
  | 'STAGE_CHANGE'
  | 'STATUS_CHANGE'
  | 'VALUE_CHANGE'
  | 'DEAL_WON'
  | 'DEAL_LOST'
  | 'DEAL_CREATED'
  | 'DEAL_REOPENED'
  | 'LEAD_CREATED'
  | 'LEAD_SNOOZED'
  | 'LEAD_LOST'
  | 'LEAD_CONVERTED_TO_CONTACT'
  | 'LEAD_CONVERTED_TO_DEAL'
  | 'TASK_CREATED'

export interface LeadActivity {
  id: string
  type: LeadActivityType
  subject: string
  description?: string | null
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | null
  callOutcome?: CallOutcome | null
  duration?: number | null
  occurredAt: string
  createdAt: string
  user?: {
    id: string
    name: string
    avatarUrl?: string
  }
}

export interface LeadTask {
  id: string
  title: string
  description: string | null
  dueDate: string
  priority: Priority
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED'
  assignee?: {
    id: string
    name: string
    avatarUrl?: string
  }
}

export interface LeadMetrics {
  totalLeads: number
  byStatus: Array<{
    status: string
    _count: number
  }>
  byStage: Array<{
    stageId: string
    _count: number
  }>
  byTemperature: Array<{
    temperature: string
    _count: number
  }>
  avgScore: number
}

export interface ConversionToContactOptions {
  accountId?: string
  createNewAccount: boolean
  accountName?: string
}

export interface ConversionToDealOptions {
  accountId?: string
  createNewAccount: boolean
  accountName?: string
  dealName: string
  dealValue?: number
  dealStageId?: string
  expectedCloseDate?: string
}

// =============================================================================
// Component Props
// =============================================================================

export interface PipelineLeadsProps {
  /** List of pipeline stages for leads */
  leadStages: LeadStage[]
  /** List of leads to display */
  leads: Lead[]
  /** Available lead sources for filtering */
  leadSources: LeadSource[]
  /** Activity history for leads */
  activities: LeadActivity[]
  /** Tasks associated with leads */
  tasks: LeadTask[]
  /** Available tags for filtering */
  tags: LeadTag[]
  /** Lead metrics summary */
  leadMetrics?: LeadMetrics
  /** ID of lead to show in detail drawer */
  detailDrawerId?: string | null
  /** Selected lead IDs for bulk actions */
  selectedIds?: string[]
  /** Called when user wants to view a lead's details */
  onViewLead?: (id: string) => void
  /** Called when user closes detail drawer */
  onCloseDrawer?: () => void
  /** Called when user creates a new tag */
  onCreateTag?: (tagData: { name: string; color?: string }) => Promise<LeadTag | null>
  /** Called when user updates tags for a lead */
  onUpdateLeadTags?: (leadId: string, tagIds: string[]) => Promise<void>
  /** Called when user wants to create a new lead */
  onCreateLead?: () => void
  /** Called when user wants to edit a lead */
  onEditLead?: (id: string, updates: Partial<Lead>) => void
  /** Called when user wants to delete a lead */
  onDeleteLead?: (id: string) => void
  /** Called when user moves a lead to a different stage */
  onMoveLead?: (leadId: string, newStageId: string) => void
  /** Called when user updates lead score */
  onUpdateScore?: (leadId: string, score: number) => void
  /** Called when user performs bulk delete on selected leads */
  onBulkDelete?: (ids: string[]) => void
  /** Called when user performs bulk move to stage on selected leads */
  onBulkMove?: (leadIds: string[], stageId: string) => void
  /** Called when user performs bulk assign owner on selected leads */
  onBulkAssignOwner?: (leadIds: string[], ownerId: string) => void
  /** Called when user wants to convert a lead to contact */
  onConvertToContact?: (leadId: string, options: ConversionToContactOptions) => void
  /** Called when user wants to convert a lead to deal */
  onConvertToDeal?: (leadId: string, options: ConversionToDealOptions) => void
  /** Called when user logs an activity for a lead */
  onLogActivity?: (data: {
    type: LeadActivityType;
    subject: string;
    description?: string;
    outcome?: 'positive' | 'neutral' | 'negative';
    duration?: number;
    occurredAt?: string;
    leadId: string;
    contactId?: string;
    dealId?: string;
  }) => Promise<{ success: boolean; error?: string }>
  /** Whether user is admin (can manage stages) */
  isAdmin?: boolean
  /** Called when admin wants to manage lead stages */
  onManageStages?: () => void
  users?: { id: string; name: string }[]
  filters?: {
    stageId?: string;
    temperature?: 'HOT' | 'WARM' | 'COLD';
    priority?: 'HIGH' | 'MEDIUM' | 'LOW';
    ownerId?: string;
    minScore?: number;
    maxScore?: number;
  }
  onFiltersChange?: (filters: NonNullable<PipelineLeadsProps['filters']>) => void
  sortBy?: string;
  onSortChange?: (sort: string) => void;
}
