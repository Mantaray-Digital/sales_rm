import { useState, useEffect } from 'react'
import type { ContactsAccountsProps, EntityTab, ViewMode } from '@/../product/sections/contacts-accounts/types'
import {
  Search,
  Plus,
  Upload,
  LayoutGrid,
  LayoutList,
  Filter,
  X,
  Mail,
  Phone,
  Building2,
  MapPin,
  Tag as TagIcon,
  User,
  Trash2,
  Edit,
  ChevronRight,
  Calendar,
} from 'lucide-react'

export function ContactsAccounts({
  contacts,
  accounts,
  leadSources,
  tags,
  activities,
  deals,
  activeTab = 'contacts',
  viewMode = 'table',
  selectedIds = [],
  detailDrawerId = null,
  onTabChange,
  onViewModeChange,
  onViewContact,
  onViewAccount,
  onCloseDrawer,
  onEditContact,
  onEditAccount,
  onDeleteContact,
  onDeleteAccount,
  onCreateContact,
  onCreateAccount,
  onBulkDelete,
  onBulkTag,
  onBulkAssignOwner,
  onImportCSV,
  onSearch,
  onFilterChange,
}: ContactsAccountsProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>([])
  const [selectedSource, setSelectedSource] = useState<string>('')
  const [showFilters, setShowFilters] = useState(false)
  const [localSelectedIds, setLocalSelectedIds] = useState<string[]>(selectedIds)
  const [drawerTab, setDrawerTab] = useState<'overview' | 'activity' | 'edit'>('overview')

  // Call onSearch when search query changes (with debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch?.(searchQuery);
    }, 300); // 300ms debounce
    return () => clearTimeout(timer);
  }, [searchQuery, onSearch]);

  const isContactsTab = activeTab === 'contacts'
  const displayData = isContactsTab ? contacts : accounts
  const selectedEntity = detailDrawerId
    ? isContactsTab
      ? contacts.find(c => c.id === detailDrawerId)
      : accounts.find(a => a.id === detailDrawerId)
    : null

  const entityActivities = selectedEntity
    ? activities.filter(a =>
        isContactsTab
          ? a.contactId === selectedEntity.id
          : a.accountId === selectedEntity.id
      )
    : []

  const entityDeals = selectedEntity
    ? deals.filter(d =>
        isContactsTab
          ? d.contactId === selectedEntity.id
          : d.accountId === selectedEntity.id
      )
    : []

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const handleToggleSelect = (id: string) => {
    setLocalSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  const handleSelectAll = () => {
    if (localSelectedIds.length === displayData.length) {
      setLocalSelectedIds([])
    } else {
      setLocalSelectedIds(displayData.map(d => d.id))
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-20">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                {isContactsTab ? 'Contacts' : 'Accounts'}
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
                Manage your {isContactsTab ? 'contact' : 'company'} database
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={onImportCSV}
                className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                Import CSV
              </button>
              <button
                onClick={isContactsTab ? onCreateContact : onCreateAccount}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {isContactsTab ? 'Add Contact' : 'Add Account'}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-2 mb-4">
            <button
              onClick={() => onTabChange?.('contacts')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'contacts'
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              Contacts ({contacts.length})
            </button>
            <button
              onClick={() => onTabChange?.('accounts')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'accounts'
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              Accounts ({accounts.length})
            </button>
          </div>

          {/* Search and controls */}
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder={`Search ${isContactsTab ? 'contacts' : 'accounts'}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 ${
                showFilters
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>

            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg p-1">
              <button
                onClick={() => onViewModeChange?.('table')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <LayoutList className="w-4 h-4" />
              </button>
              <button
                onClick={() => onViewModeChange?.('grid')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filters panel */}
          {showFilters && (
            <div className="mt-4 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Lead Source
                  </label>
                  <select
                    value={selectedSource}
                    onChange={(e) => setSelectedSource(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="">All Sources</option>
                    {leadSources.map(source => (
                      <option key={source.id} value={source.name}>{source.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Tags
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {tags.slice(0, 4).map(tag => (
                      <button
                        key={tag.id}
                        onClick={() => {
                          setSelectedFilterTags(prev =>
                            prev.includes(tag.name)
                              ? prev.filter(t => t !== tag.name)
                              : [...prev, tag.name]
                          )
                        }}
                        className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                          selectedFilterTags.includes(tag.name)
                            ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900'
                            : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 border border-transparent'
                        }`}
                      >
                        {tag.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Status
                  </label>
                  <select className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100">
                    <option>All Status</option>
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bulk actions bar */}
        {localSelectedIds.length > 0 && (
          <div className="bg-orange-50 dark:bg-orange-950/20 border-t border-orange-200 dark:border-orange-900 px-6 py-3">
            <div className="max-w-[1800px] mx-auto flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-orange-900 dark:text-orange-400">
                  {localSelectedIds.length} selected
                </span>
                <button
                  onClick={() => setLocalSelectedIds([])}
                  className="text-sm text-orange-700 dark:text-orange-400 hover:text-orange-900 dark:hover:text-orange-300"
                >
                  Clear
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onBulkTag?.(localSelectedIds, 'tag-001', activeTab)}
                  className="px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
                >
                  Add Tags
                </button>
                <button
                  onClick={() => onBulkAssignOwner?.(localSelectedIds, 'New Owner', activeTab)}
                  className="px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
                >
                  Assign Owner
                </button>
                <button
                  onClick={() => {
                    onBulkDelete?.(localSelectedIds, activeTab)
                    setLocalSelectedIds([])
                  }}
                  className="px-3 py-1.5 bg-white dark:bg-zinc-800 text-red-600 dark:text-red-400 text-sm font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main content */}
      <div className="max-w-[1800px] mx-auto px-6 py-6">
        {viewMode === 'table' ? (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-zinc-50 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
                <tr>
                  <th className="w-12 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={localSelectedIds.length === displayData.length}
                      onChange={handleSelectAll}
                      className="rounded border-zinc-300 dark:border-zinc-600"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    {isContactsTab ? 'Contact' : 'Company'}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    {isContactsTab ? 'Email / Phone' : 'Industry / Size'}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    {isContactsTab ? 'Company' : 'Contacts'}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Owner
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Tags
                  </th>
                  <th className="w-12 px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {isContactsTab
                  ? contacts.map((contact) => (
                      <tr
                        key={contact.id}
                        className="hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                        onClick={() => onViewContact?.(contact.id)}
                      >
                        <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={localSelectedIds.includes(contact.id)}
                            onChange={() => handleToggleSelect(contact.id)}
                            className="rounded border-zinc-300 dark:border-zinc-600"
                          />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center flex-shrink-0">
                              <span className="text-white text-sm font-semibold">
                                {getInitials(contact.name)}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                                {contact.name}
                              </div>
                              <div className="text-sm text-zinc-600 dark:text-zinc-400">
                                {contact.jobTitle}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="space-y-1">
                            <div className="text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                              <Mail className="w-3.5 h-3.5 text-zinc-400" />
                              {contact.email}
                            </div>
                            <div className="text-sm text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-zinc-400" />
                              {contact.phone}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-zinc-900 dark:text-zinc-100">
                            {contact.company}
                          </div>
                          {contact.isPrimaryContact && (
                            <span className="inline-block mt-1 px-2 py-0.5 bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 text-xs font-medium rounded-full">
                              Primary
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-zinc-900 dark:text-zinc-100">
                            {contact.owner}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1">
                            {contact.tags.slice(0, 2).map((tag, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs rounded-full"
                              >
                                {tag}
                              </span>
                            ))}
                            {contact.tags.length > 2 && (
                              <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs rounded-full">
                                +{contact.tags.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <ChevronRight className="w-5 h-5 text-zinc-400" />
                        </td>
                      </tr>
                    ))
                  : accounts.map((account) => (
                      <tr
                        key={account.id}
                        className="hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                        onClick={() => onViewAccount?.(account.id)}
                      >
                        <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={localSelectedIds.includes(account.id)}
                            onChange={() => handleToggleSelect(account.id)}
                            className="rounded border-zinc-300 dark:border-zinc-600"
                          />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                              <Building2 className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
                            </div>
                            <div>
                              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                                {account.name}
                              </div>
                              <div className="text-sm text-zinc-600 dark:text-zinc-400">
                                {account.website}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="space-y-1">
                            <div className="text-sm text-zinc-900 dark:text-zinc-100">
                              {account.industry}
                            </div>
                            <div className="text-sm text-zinc-600 dark:text-zinc-400">
                              {account.size} employees
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-zinc-900 dark:text-zinc-100">
                            {account.contactCount} contacts
                          </div>
                          <div className="text-sm text-zinc-600 dark:text-zinc-400">
                            {account.dealCount} deals
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-zinc-900 dark:text-zinc-100">
                            {account.owner}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1">
                            {account.tags.slice(0, 2).map((tag, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs rounded-full"
                              >
                                {tag}
                              </span>
                            ))}
                            {account.tags.length > 2 && (
                              <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs rounded-full">
                                +{account.tags.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <ChevronRight className="w-5 h-5 text-zinc-400" />
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {isContactsTab
              ? contacts.map((contact) => (
                  <div
                    key={contact.id}
                    onClick={() => onViewContact?.(contact.id)}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 hover:border-orange-300 dark:hover:border-orange-700 cursor-pointer transition-all group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-semibold">
                          {getInitials(contact.name)}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={localSelectedIds.includes(contact.id)}
                        onChange={(e) => {
                          e.stopPropagation()
                          handleToggleSelect(contact.id)
                        }}
                        className="rounded border-zinc-300 dark:border-zinc-600"
                      />
                    </div>
                    <div className="mb-3">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                        {contact.name}
                      </div>
                      <div className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">
                        {contact.jobTitle}
                      </div>
                      <div className="text-sm text-zinc-900 dark:text-zinc-100 font-medium">
                        {contact.company}
                      </div>
                    </div>
                    <div className="space-y-2 mb-3">
                      <div className="text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5" />
                        {contact.email}
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5" />
                        {contact.phone}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {contact.tags.slice(0, 3).map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              : accounts.map((account) => (
                  <div
                    key={account.id}
                    onClick={() => onViewAccount?.(account.id)}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 hover:border-orange-300 dark:hover:border-orange-700 cursor-pointer transition-all group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-12 h-12 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-6 h-6 text-zinc-600 dark:text-zinc-400" />
                      </div>
                      <input
                        type="checkbox"
                        checked={localSelectedIds.includes(account.id)}
                        onChange={(e) => {
                          e.stopPropagation()
                          handleToggleSelect(account.id)
                        }}
                        className="rounded border-zinc-300 dark:border-zinc-600"
                      />
                    </div>
                    <div className="mb-3">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                        {account.name}
                      </div>
                      <div className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">
                        {account.industry} • {account.size}
                      </div>
                    </div>
                    <div className="space-y-2 mb-3">
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">
                        {account.contactCount} contacts • {account.dealCount} deals
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5" />
                        {account.address.split(',')[1]?.trim()}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {account.tags.slice(0, 3).map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
          </div>
        )}
      </div>

      {/* Side drawer */}
      {detailDrawerId && selectedEntity && (
        <div className="fixed inset-0 z-50 flex items-start justify-end">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={onCloseDrawer}
          />
          <div className="relative w-full max-w-2xl h-full bg-white dark:bg-zinc-900 shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300">
            {/* Drawer header */}
            <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 p-6 z-10">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  {isContactsTab ? (
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xl font-semibold">
                        {getInitials((selectedEntity as any).name)}
                      </span>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-8 h-8 text-zinc-600 dark:text-zinc-400" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                      {(selectedEntity as any).name}
                    </h2>
                    {isContactsTab && (
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {(selectedEntity as any).jobTitle}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={onCloseDrawer}
                  className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
                </button>
              </div>

              {/* Drawer tabs */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDrawerTab('overview')}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    drawerTab === 'overview'
                      ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setDrawerTab('activity')}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    drawerTab === 'activity'
                      ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  Activity ({entityActivities.length})
                </button>
                <button
                  onClick={() => setDrawerTab('edit')}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    drawerTab === 'edit'
                      ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  Edit
                </button>
              </div>
            </div>

            {/* Drawer content */}
            <div className="p-6">
              {drawerTab === 'overview' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                      Contact Information
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Mail className="w-4 h-4 text-zinc-400" />
                        <span className="text-sm text-zinc-900 dark:text-zinc-100">
                          {(selectedEntity as any).email || (selectedEntity as any).website}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-zinc-400" />
                        <span className="text-sm text-zinc-900 dark:text-zinc-100">
                          {(selectedEntity as any).phone}
                        </span>
                      </div>
                      {!isContactsTab && (
                        <div className="flex items-center gap-3">
                          <MapPin className="w-4 h-4 text-zinc-400" />
                          <span className="text-sm text-zinc-900 dark:text-zinc-100">
                            {(selectedEntity as any).address}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                      Tags
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(selectedEntity as any).tags.map((tag: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                      Related Deals ({entityDeals.length})
                    </h3>
                    <div className="space-y-2">
                      {entityDeals.map((deal) => (
                        <div
                          key={deal.id}
                          className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg"
                        >
                          <div className="font-medium text-zinc-900 dark:text-zinc-100 mb-1">
                            {deal.title}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-zinc-600 dark:text-zinc-400">
                              {deal.stage}
                            </span>
                            <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
                              ${deal.value.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === 'activity' && (
                <div className="space-y-4">
                  {entityActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="pb-4 border-b border-zinc-200 dark:border-zinc-800 last:border-0"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                          {activity.type === 'call' && <Phone className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />}
                          {activity.type === 'email' && <Mail className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />}
                          {activity.type === 'meeting' && <Calendar className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />}
                          {activity.type === 'note' && <Edit className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-zinc-900 dark:text-zinc-100 mb-1">
                            {activity.title}
                          </div>
                          <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">
                            {activity.description}
                          </p>
                          <div className="text-xs text-zinc-500 dark:text-zinc-500">
                            {formatDate(activity.timestamp)} • {activity.user}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {drawerTab === 'edit' && (
                <div className="space-y-4">
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Edit functionality would go here with form fields for updating {isContactsTab ? 'contact' : 'account'} information.
                  </p>
                  <button
                    onClick={() => {
                      if (isContactsTab) {
                        onEditContact?.(selectedEntity.id, {})
                      } else {
                        onEditAccount?.(selectedEntity.id, {})
                      }
                    }}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
