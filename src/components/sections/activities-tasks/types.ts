// =============================================================================
// Data Types
// =============================================================================

export interface Activity {
  id: string
  type: 'call' | 'email' | 'meeting' | 'note'
  title: string
  description: string
  timestamp: string
  duration: number | null
  outcome: 'positive' | 'neutral' | 'negative' | null
  contactId: string | null
  contactName: string | null
  accountId: string | null
  accountName: string | null
  dealId: string | null
  dealTitle: string | null
  user: string
}

export interface Task {
  id: string
  title: string
  description: string
  dueDate: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'completed' | 'overdue'
  contactId: string | null
  contactName: string | null
  accountId: string | null
  accountName: string | null
  dealId: string | null
  dealTitle: string | null
  assignee: string
  createdAt: string
  completedAt?: string
}

export interface Contact {
  id: string
  name: string
  company: string
}

export interface Account {
  id: string
  name: string
}

export interface Deal {
  id: string
  title: string
}

export type ActivityTab = 'activities' | 'tasks'

// =============================================================================
// Component Props
// =============================================================================

export interface ActivitiesTasksProps {
  /** List of activities to display */
  activities: Activity[]
  /** List of tasks to display */
  tasks: Task[]
  /** List of contacts for filtering and linking */
  contacts: Contact[]
  /** List of accounts for filtering and linking */
  accounts: Account[]
  /** List of deals for filtering and linking */
  deals: Deal[]
  /** Current active tab (activities or tasks) */
  activeTab?: ActivityTab
  /** Called when user switches between activities and tasks tabs */
  onTabChange?: (tab: ActivityTab) => void
  /** Called when user wants to log a new activity */
  onLogActivity?: () => void
  /** Called when user wants to view an activity's details */
  onViewActivity?: (id: string) => void
  /** Called when user wants to delete an activity */
  onDeleteActivity?: (id: string) => void
  /** Called when user wants to create a new task */
  onCreateTask?: () => void
  /** Called when user wants to view a task's details */
  onViewTask?: (id: string) => void
  /** Called when user wants to edit a task */
  onEditTask?: (id: string, updates: Partial<Task>) => void
  /** Called when user wants to delete a task */
  onDeleteTask?: (id: string) => void
  /** Called when user marks a task as complete */
  onCompleteTask?: (id: string) => void
  /** Called when user wants to navigate to a linked contact */
  onViewContact?: (id: string) => void
  /** Called when user wants to navigate to a linked account */
  onViewAccount?: (id: string) => void
  /** Called when user wants to navigate to a linked deal */
  onViewDeal?: (id: string) => void
}
