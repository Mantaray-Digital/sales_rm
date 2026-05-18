'use client';

import { useEffect, useRef, useState } from 'react'
import { Menu, X, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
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
  const sidebarRef = useRef<HTMLElement>(null)
  const mobileToggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
        mobileToggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebarRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileMenuOpen]);

  return (
    <div className="flex h-[100dvh] bg-zinc-50 dark:bg-zinc-950">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:bg-orange-500 focus:text-white focus:rounded-lg focus:shadow-lg"
      >
        Skip to main content
      </a>

      <button
        ref={mobileToggleRef}
        type="button"
        onClick={() => setIsMobileMenuOpen((v) => !v)}
        aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isMobileMenuOpen}
        aria-controls="primary-sidebar"
        className="lg:hidden fixed top-3 left-3 z-50 p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
      >
        {isMobileMenuOpen ? (
          <X className="w-5 h-5 text-zinc-900 dark:text-zinc-100" aria-hidden="true" />
        ) : (
          <Menu className="w-5 h-5 text-zinc-900 dark:text-zinc-100" aria-hidden="true" />
        )}
      </button>

      <aside
        ref={sidebarRef}
        id="primary-sidebar"
        aria-label="Primary"
        {...(isMobileMenuOpen ? { role: 'dialog', 'aria-modal': true } : {})}
        className={`
          ${isCollapsed ? 'w-[72px]' : 'w-60'}
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          fixed lg:relative top-0 left-0 h-[100dvh] lg:h-[calc(100dvh-2rem)]
          lg:m-4 lg:ml-4 lg:my-4
          bg-white dark:bg-zinc-900
          border border-zinc-200 dark:border-zinc-800
          lg:rounded-xl lg:shadow-lg
          transition-all duration-200 ease-in-out
          z-40 flex flex-col overflow-hidden
        `}
      >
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
          <button
            type="button"
            onClick={() => setIsCollapsed((v) => !v)}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-pressed={isCollapsed}
            className={`hidden lg:flex p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${isCollapsed ? 'mx-auto' : 'ml-auto'}`}
          >
            {isCollapsed ? (
              <ChevronRight className="w-5 h-5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-5 h-5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
            )}
          </button>
        </div>

        <MainNav
          items={navigationItems}
          isCollapsed={isCollapsed}
          onSearch={onSearch}
        />

        <div className="px-3 py-2 border-t border-zinc-200 dark:border-zinc-800">
          <NotificationsDropdown />
        </div>

        {user && (
          <UserMenu
            user={user}
            isCollapsed={isCollapsed}
            onLogout={onLogout}
          />
        )}
      </aside>

      {isMobileMenuOpen && (
        <div
          aria-hidden="true"
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 overflow-y-auto overflow-x-hidden lg:mr-4 focus:outline-none"
      >
        <div className="lg:my-4 lg:mr-0">{children}</div>
      </main>

      <button
        type="button"
        onClick={() => setIsQuickAddOpen(true)}
        className="fixed right-4 lg:right-6 w-12 h-12 lg:w-14 lg:h-14 bg-orange-500 hover:bg-orange-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center z-30 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
        style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 5rem)' }}
        aria-label="Quick add task"
      >
        <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform" aria-hidden="true" />
      </button>

      <QuickAddTaskModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
      />
    </div>
  )
}
