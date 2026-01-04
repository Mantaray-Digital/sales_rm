import { Search } from 'lucide-react'
import type { NavigationItem } from './AppShell'

interface MainNavProps {
  items: NavigationItem[]
  isCollapsed: boolean
  onNavigate?: (href: string) => void
  onSearch?: () => void
}

export function MainNav({ items, isCollapsed, onNavigate, onSearch }: MainNavProps) {
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {/* Command palette / Search */}
      <button
        onClick={onSearch}
        className={`
          ${isCollapsed ? 'justify-center' : 'justify-start'}
          w-full flex items-center gap-3 px-3 py-2.5 mb-4
          bg-zinc-100 dark:bg-zinc-800
          border border-zinc-200 dark:border-zinc-700
          hover:border-orange-300 dark:hover:border-orange-700
          text-zinc-600 dark:text-zinc-400
          rounded-lg transition-all
          group
        `}
      >
        <Search className="w-5 h-5 flex-shrink-0 group-hover:text-orange-500" />
        {!isCollapsed && (
          <>
            <span className="text-sm flex-1 text-left">Search...</span>
            <kbd className="px-2 py-0.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-600 rounded">
              ⌘K
            </kbd>
          </>
        )}
      </button>

      {/* Navigation items */}
      {items.map((item) => {
        const isActive = item.isActive
        return (
          <button
            key={item.href}
            onClick={() => onNavigate?.(item.href)}
            className={`
              ${isCollapsed ? 'justify-center' : 'justify-start'}
              ${
                isActive
                  ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-900'
                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 border-transparent'
              }
              w-full flex items-center gap-3 px-3 py-2.5
              border rounded-lg transition-all
              relative group
            `}
          >
            <span className="flex-shrink-0">{item.icon}</span>
            {!isCollapsed && (
              <span className="text-sm font-medium flex-1 text-left">
                {item.label}
              </span>
            )}
            {item.badge !== undefined && item.badge > 0 && (
              <span
                className={`
                  ${isCollapsed ? 'absolute -top-1 -right-1' : ''}
                  flex items-center justify-center
                  min-w-[20px] h-5 px-1.5
                  text-xs font-semibold
                  ${
                    item.badge > 5
                      ? 'bg-orange-500 text-white'
                      : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
                  }
                  rounded-full
                `}
              >
                {item.badge > 99 ? '99+' : item.badge}
              </span>
            )}
            {isCollapsed && (
              <span className="absolute left-full ml-2 px-2 py-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity">
                {item.label}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
