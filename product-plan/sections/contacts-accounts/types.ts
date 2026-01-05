// =============================================================================
// Data Types
// =============================================================================

export interface Contact {
  id: string
  name: string
  email: string
  phone: string
  mobile: string | null
  jobTitle: string
  company: string
  accountId: string | null
  isPrimaryContact: boolean
  status: 'active' | 'inactive'
  leadSource: string
  tags: string[]
  owner: string
  avatarUrl: string | null
  createdAt: string
  lastContactedAt: string
}

export interface Account {
  id: string
  name: string
  industry: string
  size: string
  revenue: number
  website: string
  address?: string
  street?: string
  city?: string
  state?: string
  zip?: string
  country?: string
  status: 'active' | 'inactive'
  clientStatus: 'Prospect' | 'Active Client' | 'At Risk' | 'Churned'
  tags: string[]
  owner: string
  primaryContactId: string
  contactCount: number
  dealCount: number
  createdAt: string
  lastContactedAt: string
}

export interface LeadSource {
  id: string
  name: string
}

export interface Tag {
  id: string
  name: string
  color: string
}

export interface Activity {
  id: string
  type: 'call' | 'email' | 'meeting' | 'note'
  title: string
  description: string
  timestamp: string
  duration?: number
  outcome?: 'positive' | 'neutral' | 'negative'
  contactId: string
  accountId: string
  user: string
}

export interface Deal {
  id: string
  title: string
  value: number
  stage: string
  contactId: string
  accountId: string
}

export type ViewMode = 'table' | 'grid'
export type EntityTab = 'contacts' | 'accounts'

// =============================================================================
// Component Props
// =============================================================================

export interface ContactsAccountsProps {
  /** List of contacts to display */
  contacts: Contact[]
  /** List of accounts to display */
  accounts: Account[]
  /** Available lead sources for filtering and creation */
  leadSources: LeadSource[]
  /** Available tags for filtering and bulk actions */
  tags: Tag[]
  /** Activity history for selected contact/account */
  activities: Activity[]
  /** Deals associated with contacts/accounts */
  deals: Deal[]
  /** Current active tab (contacts or accounts) */
  activeTab?: EntityTab
  /** Current view mode (table or grid) */
  viewMode?: ViewMode
  /** Selected contact/account IDs for bulk actions */
  selectedIds?: string[]
  /** ID of contact/account to show in detail drawer */
  detailDrawerId?: string | null
  /** Called when user switches between contacts and accounts tabs */
  onTabChange?: (tab: EntityTab) => void
  /** Called when user toggles between table and grid views */
  onViewModeChange?: (mode: ViewMode) => void
  /** Called when user wants to view a contact's details */
  onViewContact?: (id: string) => void
  /** Called when user wants to view an account's details */
  onViewAccount?: (id: string) => void
  /** Called when detail drawer should be closed */
  onCloseDrawer?: () => void
  /** Called when user wants to edit a contact */
  onEditContact?: (id: string, updates: Partial<Contact>) => void
  /** Called when user wants to edit an account */
  onEditAccount?: (id: string, updates: Partial<Account>) => void
  /** Called when user wants to delete a contact */
  onDeleteContact?: (id: string) => void
  /** Called when user wants to delete an account */
  onDeleteAccount?: (id: string) => void
  /** Called when user wants to create a new contact */
  onCreateContact?: () => void
  /** Called when user wants to create a new account */
  onCreateAccount?: () => void
  /** Called when user performs bulk delete on selected items */
  onBulkDelete?: (ids: string[], type: EntityTab) => void
  /** Called when user performs bulk tag assignment on selected items */
  onBulkTag?: (ids: string[], tagId: string, type: EntityTab) => void
  /** Called when user performs bulk owner assignment on selected items */
  onBulkAssignOwner?: (ids: string[], owner: string, type: EntityTab) => void
  /** Called when user wants to import contacts via CSV */
  onImportCSV?: () => void
  /** Called when user uploads a profile photo for a contact */
  onUploadPhoto?: (contactId: string, file: File) => void
  /** Called when user links a contact to an account */
  onLinkContactToAccount?: (contactId: string, accountId: string) => void
  /** Called when user marks a contact as primary for an account */
  onSetPrimaryContact?: (contactId: string, accountId: string) => void
  /** Called when user searches for contacts/accounts */
  onSearch?: (query: string) => void
  /** Called when user changes filters */
  onFilterChange?: (filters: { source?: string; tags?: string[]; status?: string }) => void
  /** Called when user wants to manage tags */
  onManageTags?: () => void
}
