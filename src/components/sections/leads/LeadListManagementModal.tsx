'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Plus,
  GripVertical,
  Trash2,
  Edit3,
  Star,
  FolderOpen,
  Check,
} from 'lucide-react';
import type { Id } from '@/convex/_generated/dataModel';

interface LeadList {
  _id: Id<"leadLists">;
  name: string;
  description?: string;
  color: string;
  icon?: string;
  isDefault: boolean;
  useCustomStages: boolean;
  _count: {
    leads: number;
    forms: number;
  };
}

interface LeadListManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  lists: LeadList[];
  onCreateList: (data: { name: string; description?: string; color: string; useCustomStages?: boolean }) => Promise<void>;
  onUpdateList: (id: Id<"leadLists">, data: { name?: string; description?: string; color?: string; useCustomStages?: boolean }) => Promise<void>;
  onDeleteList: (id: Id<"leadLists">) => Promise<void>;
  onSetDefault: (id: Id<"leadLists">) => Promise<void>;
  onReorderLists: (listIds: Id<"leadLists">[]) => Promise<void>;
}

const COLOR_OPTIONS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#10b981', '#14b8a6',
  '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
  '#f43f5e', '#78716c', '#71717a', '#64748b',
];

export function LeadListManagementModal({
  isOpen,
  onClose,
  lists,
  onCreateList,
  onUpdateList,
  onDeleteList,
  onSetDefault,
  onReorderLists: _onReorderLists,
}: LeadListManagementModalProps) {
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingList, setEditingList] = useState<LeadList | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3b82f6',
    useCustomStages: false,
  });
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<Id<"leadLists"> | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setMode('list');
      setEditingList(null);
      setFormData({ name: '', description: '', color: '#3b82f6', useCustomStages: false });
      setDeleteConfirm(null);
    }
  }, [isOpen]);

  const handleStartCreate = () => {
    setFormData({ name: '', description: '', color: '#3b82f6', useCustomStages: false });
    setMode('create');
  };

  const handleStartEdit = (list: LeadList) => {
    setEditingList(list);
    setFormData({
      name: list.name,
      description: list.description || '',
      color: list.color,
      useCustomStages: list.useCustomStages,
    });
    setMode('edit');
  };

  const handleSave = async () => {
    if (!formData.name.trim()) return;

    setSaving(true);
    try {
      if (mode === 'create') {
        await onCreateList({
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          color: formData.color,
          useCustomStages: formData.useCustomStages,
        });
      } else if (mode === 'edit' && editingList) {
        await onUpdateList(editingList._id, {
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          color: formData.color,
          useCustomStages: formData.useCustomStages,
        });
      }
      setMode('list');
      setEditingList(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: Id<"leadLists">) => {
    setSaving(true);
    try {
      await onDeleteList(id);
      setDeleteConfirm(null);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-700">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {mode === 'list' && 'Manage Lead Lists'}
            {mode === 'create' && 'Create New List'}
            {mode === 'edit' && 'Edit List'}
          </h2>
          <button
            onClick={mode === 'list' ? onClose : () => setMode('list')}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {mode === 'list' && (
            <div className="space-y-2">
              {lists.length === 0 ? (
                <div className="text-center py-8">
                  <FolderOpen className="w-12 h-12 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-500 dark:text-zinc-400 mb-4">No lead lists yet</p>
                  <button
                    onClick={handleStartCreate}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
                  >
                    Create Your First List
                  </button>
                </div>
              ) : (
                <>
                  {lists.map((list) => (
                    <div
                      key={list._id}
                      className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg group"
                    >
                      <GripVertical className="w-4 h-4 text-zinc-400 cursor-grab" />
                      <div
                        className="w-4 h-4 rounded flex-shrink-0"
                        style={{ backgroundColor: list.color }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {list.name}
                          </span>
                          {list.isDefault && (
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 flex-shrink-0" />
                          )}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          {list._count.leads} leads · {list._count.forms} forms
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!list.isDefault && (
                          <button
                            onClick={() => onSetDefault(list._id)}
                            className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded transition-colors"
                            title="Set as default"
                          >
                            <Star className="w-4 h-4 text-zinc-400" />
                          </button>
                        )}
                        <button
                          onClick={() => handleStartEdit(list)}
                          className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded transition-colors"
                          title="Edit list"
                        >
                          <Edit3 className="w-4 h-4 text-zinc-400" />
                        </button>
                        {!list.isDefault && (
                          <button
                            onClick={() => setDeleteConfirm(list._id)}
                            className="p-1.5 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-colors"
                            title="Delete list"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {(mode === 'create' || mode === 'edit') && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  List Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="e.g., Website Leads, Event Leads"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                  placeholder="Optional description for this list"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setFormData({ ...formData, color })}
                      className={`w-8 h-8 rounded-lg transition-all ${
                        formData.color === color
                          ? 'ring-2 ring-offset-2 ring-zinc-900 dark:ring-zinc-100 dark:ring-offset-zinc-900'
                          : 'hover:scale-110'
                      }`}
                      style={{ backgroundColor: color }}
                    >
                      {formData.color === color && (
                        <Check className="w-4 h-4 text-white mx-auto" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.useCustomStages}
                    onChange={(e) => setFormData({ ...formData, useCustomStages: e.target.checked })}
                    className="w-4 h-4 text-orange-500 border-zinc-300 rounded focus:ring-orange-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Use custom stages
                    </span>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Override organization-wide stages with custom stages for this list
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>

        {mode === 'list' && lists.length > 0 && (
          <div className="p-4 border-t border-zinc-200 dark:border-zinc-700">
            <button
              onClick={handleStartCreate}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create New List
            </button>
          </div>
        )}

        {(mode === 'create' || mode === 'edit') && (
          <div className="flex justify-end gap-3 p-4 border-t border-zinc-200 dark:border-zinc-700">
            <button
              type="button"
              onClick={() => setMode('list')}
              className="px-4 py-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !formData.name.trim()}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white rounded-lg font-medium transition-colors"
            >
              {saving ? 'Saving...' : mode === 'create' ? 'Create List' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-sm p-6">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              Delete List?
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
              This will permanently delete this list. Leads in this list will be moved to &quot;All Leads&quot; (no list assigned).
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={saving}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white rounded-lg font-medium transition-colors"
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
