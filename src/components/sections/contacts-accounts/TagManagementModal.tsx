'use client';

import { useState } from 'react';
import { X, Plus, Edit2, Trash2, Check } from 'lucide-react';

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface TagManagementModalProps {
  isOpen: boolean;
  tags: Tag[];
  onClose: () => void;
  onCreate: (data: { name: string; color: string }) => Promise<{ success: boolean; error?: string }>;
  onUpdate: (id: string, data: { name: string; color: string }) => Promise<{ success: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ success: boolean; error?: string }>;
}

const PRESET_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#f59e0b', // amber
  '#eab308', // yellow
  '#84cc16', // lime
  '#22c55e', // green
  '#10b981', // emerald
  '#14b8a6', // teal
  '#06b6d4', // cyan
  '#0ea5e9', // sky
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#a855f7', // purple
  '#d946ef', // fuchsia
  '#ec4899', // pink
];

export function TagManagementModal({
  isOpen,
  tags,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: TagManagementModalProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(PRESET_COLORS[0]);
  const [editTagName, setEditTagName] = useState('');
  const [editTagColor, setEditTagColor] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCreate = async () => {
    if (!newTagName.trim()) {
      setError('Tag name is required');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const result = await onCreate({ name: newTagName.trim(), color: newTagColor });

    if (result.success) {
      setNewTagName('');
      setNewTagColor(PRESET_COLORS[0]);
      setIsCreating(false);
    } else {
      setError(result.error || 'Failed to create tag');
    }

    setIsSubmitting(false);
  };

  const handleUpdate = async (id: string) => {
    if (!editTagName.trim()) {
      setError('Tag name is required');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const result = await onUpdate(id, { name: editTagName.trim(), color: editTagColor });

    if (result.success) {
      setEditingId(null);
      setEditTagName('');
      setEditTagColor('');
    } else {
      setError(result.error || 'Failed to update tag');
    }

    setIsSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this tag? It will be removed from all contacts and accounts.')) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const result = await onDelete(id);

    if (!result.success) {
      setError(result.error || 'Failed to delete tag');
    }

    setIsSubmitting(false);
  };

  const startEdit = (tag: Tag) => {
    setEditingId(tag.id);
    setEditTagName(tag.name);
    setEditTagColor(tag.color);
    setIsCreating(false);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTagName('');
    setEditTagColor('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Manage Tags
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Tag list */}
          <div className="space-y-2 mb-4">
            {tags.length === 0 && !isCreating && (
              <div className="text-center py-8">
                <p className="text-zinc-500 dark:text-zinc-400 mb-4">No tags yet</p>
                <button
                  onClick={() => setIsCreating(true)}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Create your first tag
                </button>
              </div>
            )}

            {tags.map((tag) => (
              <div
                key={tag.id}
                className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg"
              >
                {editingId === tag.id ? (
                  <>
                    <div
                      className="w-6 h-6 rounded-full flex-shrink-0 cursor-pointer relative group"
                      style={{ backgroundColor: editTagColor }}
                    >
                      <div className="absolute top-full left-0 mt-2 hidden group-hover:flex flex-wrap gap-1 p-2 bg-white dark:bg-zinc-900 rounded-lg shadow-lg z-10 w-40">
                        {PRESET_COLORS.map((color) => (
                          <button
                            key={color}
                            onClick={() => setEditTagColor(color)}
                            className={`w-6 h-6 rounded-full ${editTagColor === color ? 'ring-2 ring-offset-2 ring-orange-500' : ''}`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={editTagName}
                      onChange={(e) => setEditTagName(e.target.value)}
                      className="flex-1 px-2 py-1 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-sm text-zinc-900 dark:text-zinc-100"
                      autoFocus
                    />
                    <button
                      onClick={() => handleUpdate(tag.id)}
                      disabled={isSubmitting}
                      className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-950/20 rounded transition-colors"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="p-1.5 text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <div
                      className="w-6 h-6 rounded-full flex-shrink-0"
                      style={{ backgroundColor: tag.color }}
                    />
                    <span className="flex-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {tag.name}
                    </span>
                    <button
                      onClick={() => startEdit(tag)}
                      className="p-1.5 text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(tag.id)}
                      disabled={isSubmitting}
                      className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Create new tag form */}
          {isCreating && (
            <div className="p-4 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900 rounded-lg">
              <h4 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-3">
                New Tag
              </h4>
              <div className="flex items-center gap-3 mb-3">
                <div className="relative group">
                  <div
                    className="w-8 h-8 rounded-full cursor-pointer"
                    style={{ backgroundColor: newTagColor }}
                  />
                  <div className="absolute top-full left-0 mt-2 hidden group-hover:flex flex-wrap gap-1 p-2 bg-white dark:bg-zinc-900 rounded-lg shadow-lg z-10 w-40">
                    {PRESET_COLORS.map((color) => (
                      <button
                        key={color}
                        onClick={() => setNewTagColor(color)}
                        className={`w-6 h-6 rounded-full ${newTagColor === color ? 'ring-2 ring-offset-2 ring-orange-500' : ''}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Tag name"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  className="flex-1 px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setNewTagName('');
                    setNewTagColor(PRESET_COLORS[0]);
                  }}
                  className="px-3 py-1.5 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={isSubmitting || !newTagName.trim()}
                  className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 disabled:bg-zinc-300 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
                >
                  Create
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {tags.length > 0 && !isCreating && (
          <div className="p-6 border-t border-zinc-200 dark:border-zinc-800">
            <button
              onClick={() => {
                setIsCreating(true);
                setEditingId(null);
              }}
              className="w-full px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add New Tag
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
