'use client';

import { useState } from 'react'
import { LogOut, ChevronUp } from 'lucide-react'
import type { User } from './AppShell'

interface UserMenuProps {
  user: User
  isCollapsed: boolean
  onLogout?: () => void
}

export function UserMenu({ user, isCollapsed, onLogout }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false)

  const roleColors = {
    Admin: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400',
    Manager: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
    Rep: 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300',
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="border-t border-zinc-200 dark:border-zinc-800 p-3">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`
            ${isCollapsed ? 'justify-center' : 'justify-start'}
            w-full flex items-center gap-3 px-3 py-2.5
            hover:bg-zinc-100 dark:hover:bg-zinc-800
            rounded-lg transition-all
            group
          `}
        >
          {/* Avatar */}
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-white text-xs font-semibold">
                {getInitials(user.name)}
              </span>
            )}
          </div>

          {!isCollapsed && (
            <>
              <div className="flex-1 text-left min-w-0">
                <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {user.name}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {user.role}
                </div>
              </div>
              <ChevronUp
                className={`w-4 h-4 text-zinc-400 transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </>
          )}

          {/* Tooltip for collapsed state */}
          {isCollapsed && (
            <span className="absolute left-full ml-2 px-2 py-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity">
              {user.name} ({user.role})
            </span>
          )}
        </button>

        {/* Dropdown menu */}
        {isOpen && !isCollapsed && (
          <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg overflow-hidden">
            <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {user.name}
              </div>
              <span
                className={`inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded ${
                  roleColors[user.role]
                }`}
              >
                {user.role}
              </span>
            </div>
            <button
              onClick={() => {
                setIsOpen(false)
                onLogout?.()
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
