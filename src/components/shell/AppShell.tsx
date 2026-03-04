'use client';

import { useState } from 'react'
import { Menu, X, Plus } from 'lucide-react'
import { MainNav } from './MainNav'
import { UserMenu } from './UserMenu'
import { NotificationsDropdown } from './NotificationsDropdown'
import { QuickAddTaskModal } from './QuickAddTaskModal'

export interface NavigationItem {
  label: string
  href: string
  icon: React.ReactNode
  isActive?: boolean
  badge?: number
}

export interface User {
  name: string
  role: 'Admin' | 'Manager' | 'Rep'
  avatarUrl?: string
}

export interface AppShellProps {
  children: React.ReactNode
  navigationItems: NavigationItem[]
  user?: User
  onLogout?: () => void
  onSearch?: () => void
}

export function AppShell({
  children,
  navigationItems,
  user,
  onLogout,
  onSearch,
}: AppShellProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg"
      >
        {isMobileMenuOpen ? (
          <X className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
        ) : (
          <Menu className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
        )}
      </button>

      {/* Sidebar - floating on desktop, overlay on mobile */}
      <aside
        className={`
          ${isCollapsed ? 'w-[72px]' : 'w-60'}
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          fixed lg:relative top-0 left-0 h-full lg:h-[calc(100vh-2rem)]
          lg:m-4 lg:ml-4 lg:my-4
          bg-white dark:bg-zinc-900
          border border-zinc-200 dark:border-zinc-800
          lg:rounded-xl lg:shadow-lg
          transition-all duration-200 ease-in-out
          z-40 flex flex-col overflow-hidden
        `}
      >
        {/* Logo and collapse toggle */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">SR</span>
              </div>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">
                SalesRM
              </span>
            </div>
          )}
          {!isCollapsed && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden lg:flex p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors ml-auto"
            >
              <Menu className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
            </button>
          )}
          {isCollapsed && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden lg:flex p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors mx-auto"
            >
              <Menu className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
            </button>
          )}
        </div>

        {/* Main navigation */}
        <MainNav
          items={navigationItems}
          isCollapsed={isCollapsed}
          onSearch={onSearch}
        />

        {/* Notifications */}
        <div className="px-3 py-2 border-t border-zinc-200 dark:border-zinc-800">
          <NotificationsDropdown />
        </div>

        {/* User menu */}
        {user && (
          <UserMenu
            user={user}
            isCollapsed={isCollapsed}
            onLogout={onLogout}
          />
        )}
      </aside>

      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main content area */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden lg:mr-4">
        <div className="lg:my-4 lg:mr-0">{children}</div>
      </main>

      {/* Floating Action Button for Quick Add Task */}
      <button
        onClick={() => setIsQuickAddOpen(true)}
        className="fixed bottom-20 right-4 w-12 h-12 lg:bottom-6 lg:right-6 lg:w-14 lg:h-14 bg-orange-500 hover:bg-orange-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center z-30 group"
        aria-label="Quick add task"
      >
        <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform" />
      </button>

      <QuickAddTaskModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
      />
    </div>
  )
}
