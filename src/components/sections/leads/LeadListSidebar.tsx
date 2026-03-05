'use client';

import { useState } from 'react';
import {
  Plus,
  FolderOpen,
  MoreHorizontal,
  Star,
  Settings,
  Trash2,
  Edit3,
  ChevronRight,
  Layers,
  Ban,
  Clock,
} from 'lucide-react';
import type { Id } from '@/convex/_generated/dataModel';

interface LeadList {
  _id: Id<"leadLists">;
  name: string;
  color: string;
  icon?: string;
  isDefault: boolean;
  _count: {
    leads: number;
    forms: number;
  };
}

type FilterType = 'all' | 'lost' | 'snoozed' | 'list';

interface LeadListSidebarProps {
  lists: LeadList[];
  selectedListId: Id<"leadLists"> | null;
  selectedFilter: FilterType;
  allLeadsCount: number;
  lostLeadsCount?: number;
  snoozedLeadsCount?: number;
  onSelectList: (listId: Id<"leadLists"> | null) => void;
  onSelectFilter: (filter: FilterType) => void;
  onCreateList: () => void;
  onEditList: (listId: Id<"leadLists">) => void;
  onDeleteList: (listId: Id<"leadLists">) => void;
  onSetDefault: (listId: Id<"leadLists">) => void;
  onManageLists: () => void;
  isAdmin: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function LeadListSidebar({
  lists,
  selectedListId,
  selectedFilter,
  allLeadsCount,
  lostLeadsCount = 0,
  snoozedLeadsCount = 0,
  onSelectList,
  onSelectFilter,
  onCreateList,
  onEditList,
  onDeleteList,
  onSetDefault,
  onManageLists,
  isAdmin,
  isCollapsed = false,
  onToggleCollapse,
}: LeadListSidebarProps) {
  const [contextMenu, setContextMenu] = useState<{ listId: Id<"leadLists">; x: number; y: number } | null>(null);
  const [hoveredList, setHoveredList] = useState<Id<"leadLists"> | null>(null);

  const handleContextMenu = (e: React.MouseEvent, listId: Id<"leadLists">) => {
    e.preventDefault();
    setContextMenu({ listId, x: e.clientX, y: e.clientY });
  };

  const closeContextMenu = () => setContextMenu(null);

  if (isCollapsed) {
    return (
      <div className="hidden lg:flex w-12 h-full flex-shrink-0 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex-col items-center py-3">
        <button
          onClick={onToggleCollapse}
          className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          title="Expand sidebar"
        >
          <ChevronRight className="w-4 h-4 text-zinc-500" />
        </button>
        <div className="mt-4 space-y-2">
          <button
            onClick={() => { onSelectFilter('all'); onSelectList(null); }}
            className={`p-2 rounded-lg transition-colors ${
              selectedFilter === 'all' && selectedListId === null
                ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-600'
                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500'
            }`}
            title="All Leads"
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            onClick={() => { onSelectFilter('lost'); onSelectList(null); }}
            className={`p-2 rounded-lg transition-colors ${
              selectedFilter === 'lost'
                ? 'bg-red-100 dark:bg-red-900/30 text-red-600'
                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500'
            }`}
            title="Lost Leads"
          >
            <Ban className="w-4 h-4" />
          </button>
          <button
            onClick={() => { onSelectFilter('snoozed'); onSelectList(null); }}
            className={`p-2 rounded-lg transition-colors ${
              selectedFilter === 'snoozed'
                ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600'
                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500'
            }`}
            title="Snoozed Leads"
          >
            <Clock className="w-4 h-4" />
          </button>
          {lists.map((list) => (
            <button
              key={list._id}
              onClick={() => { onSelectFilter('list'); onSelectList(list._id); }}
              className={`p-2 rounded-lg transition-colors ${
                selectedFilter === 'list' && selectedListId === list._id
                  ? 'bg-orange-100 dark:bg-orange-900/30'
                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
              title={list.name}
            >
              <div
                className="w-4 h-4 rounded"
                style={{ backgroundColor: list.color }}
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="hidden lg:flex w-56 h-full flex-shrink-0 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex-col">
        <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Lead Lists</h3>
            <div className="flex items-center gap-1">
              {isAdmin && (
                <button
                  onClick={onCreateList}
                  className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                  title="Create new list"
                >
                  <Plus className="w-4 h-4 text-zinc-500" />
                </button>
              )}
              {onToggleCollapse && (
                <button
                  onClick={onToggleCollapse}
                  className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                  title="Collapse sidebar"
                >
                  <ChevronRight className="w-4 h-4 text-zinc-500 rotate-180" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          <button
            onClick={() => { onSelectFilter('all'); onSelectList(null); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
              selectedFilter === 'all' && selectedListId === null
                ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400'
                : 'hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <Layers className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-sm font-medium truncate">All Leads</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">{allLeadsCount}</span>
          </button>

          <div className="mt-2 px-3">
            <div className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
              Filters
            </div>
          </div>

          <button
            onClick={() => { onSelectFilter('lost'); onSelectList(null); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
              selectedFilter === 'lost'
                ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                : 'hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <Ban className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-sm font-medium truncate">Lost Leads</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">{lostLeadsCount}</span>
          </button>

          <button
            onClick={() => { onSelectFilter('snoozed'); onSelectList(null); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
              selectedFilter === 'snoozed'
                ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'
                : 'hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <Clock className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-sm font-medium truncate">Snoozed</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">{snoozedLeadsCount}</span>
          </button>

          <div className="mt-2 px-3">
            <div className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
              Lists
            </div>
          </div>

          {lists.length === 0 ? (
            <div className="px-3 py-4 text-center">
              <FolderOpen className="w-8 h-8 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
              <p className="text-sm text-zinc-500 dark:text-zinc-400">No lists yet</p>
              {isAdmin && (
                <button
                  onClick={onCreateList}
                  className="mt-2 text-sm text-orange-500 hover:text-orange-600 font-medium"
                >
                  Create your first list
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-0.5">
              {lists.map((list) => (
                <div
                  key={list._id}
                  onMouseEnter={() => setHoveredList(list._id)}
                  onMouseLeave={() => setHoveredList(null)}
                  onContextMenu={(e) => handleContextMenu(e, list._id)}
                  className="relative"
                >
                  <button
                    onClick={() => { onSelectFilter('list'); onSelectList(list._id); }}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                      selectedFilter === 'list' && selectedListId === list._id
                        ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <div
                      className="w-3 h-3 rounded flex-shrink-0"
                      style={{ backgroundColor: list.color }}
                    />
                    <span className="flex-1 text-sm font-medium truncate">{list.name}</span>
                    <div className="flex items-center gap-1">
                      {list.isDefault && (
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      )}
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {list._count.leads}
                      </span>
                    </div>
                  </button>
                  
                  {hoveredList === list._id && isAdmin && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleContextMenu(e, list._id);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded transition-colors"
                    >
                      <MoreHorizontal className="w-4 h-4 text-zinc-400" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
            <button
              onClick={onManageLists}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              <Settings className="w-4 h-4" />
              Manage Lists
            </button>
          </div>
        )}
      </div>

      {contextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={closeContextMenu}
          />
          <div
            className="fixed z-50 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1 min-w-[160px]"
            style={{ top: contextMenu.y, left: contextMenu.x }}
          >
            <button
              onClick={() => {
                onEditList(contextMenu.listId);
                closeContextMenu();
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
            >
              <Edit3 className="w-4 h-4" />
              Edit List
            </button>
            {!lists.find(l => l._id === contextMenu.listId)?.isDefault && (
              <button
                onClick={() => {
                  onSetDefault(contextMenu.listId);
                  closeContextMenu();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
              >
                <Star className="w-4 h-4" />
                Set as Default
              </button>
            )}
            {!lists.find(l => l._id === contextMenu.listId)?.isDefault && (
              <button
                onClick={() => {
                  onDeleteList(contextMenu.listId);
                  closeContextMenu();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <Trash2 className="w-4 h-4" />
                Delete List
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
}
