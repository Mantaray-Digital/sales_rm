'use client';

import { useState } from 'react';
import {
  X,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Trophy,
  XCircle,
  Tag,
} from 'lucide-react';

interface Reason {
  id: string;
  name: string;
  category?: string;
}

interface ReasonsManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  wonReasons: Reason[];
  lostReasons: Reason[];
  onCreateWonReason: (data: { name: string; category?: string }) => Promise<{ success: boolean; error?: string }>;
  onUpdateWonReason: (id: string, data: { name?: string; category?: string }) => Promise<{ success: boolean; error?: string }>;
  onDeleteWonReason: (id: string) => Promise<{ success: boolean; error?: string }>;
  onCreateLostReason: (data: { name: string; category?: string }) => Promise<{ success: boolean; error?: string }>;
  onUpdateLostReason: (id: string, data: { name?: string; category?: string }) => Promise<{ success: boolean; error?: string }>;
  onDeleteLostReason: (id: string) => Promise<{ success: boolean; error?: string }>;
}

type ReasonType = 'won' | 'lost';

export function ReasonsManagementModal({
  isOpen,
  onClose,
  wonReasons,
  lostReasons,
  onCreateWonReason,
  onUpdateWonReason,
  onDeleteWonReason,
  onCreateLostReason,
  onUpdateLostReason,
  onDeleteLostReason,
}: ReasonsManagementModalProps) {
  const [activeTab, setActiveTab] = useState<ReasonType>('won');
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reasons = activeTab === 'won' ? wonReasons : lostReasons;

  // Get unique categories for suggestions
  const categories = [...new Set(reasons.map(r => r.category).filter(Boolean))];

  const handleCreate = async () => {
    if (!newName.trim()) {
      setError('Name is required');
      return;
    }

    setIsLoading(true);
    setError(null);

    const createFn = activeTab === 'won' ? onCreateWonReason : onCreateLostReason;
    const result = await createFn({
      name: newName.trim(),
      category: newCategory.trim() || undefined,
    });

    if (result.success) {
      setNewName('');
      setNewCategory('');
      setIsAdding(false);
    } else {
      setError(result.error || 'Failed to create reason');
    }

    setIsLoading(false);
  };

  const handleUpdate = async (id: string) => {
    if (!editName.trim()) {
      setError('Name is required');
      return;
    }

    setIsLoading(true);
    setError(null);

    const updateFn = activeTab === 'won' ? onUpdateWonReason : onUpdateLostReason;
    const result = await updateFn(id, {
      name: editName.trim(),
      category: editCategory.trim() || undefined,
    });

    if (result.success) {
      setEditingId(null);
      setEditName('');
      setEditCategory('');
    } else {
      setError(result.error || 'Failed to update reason');
    }

    setIsLoading(false);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
      return;
    }

    setIsLoading(true);
    setError(null);

    const deleteFn = activeTab === 'won' ? onDeleteWonReason : onDeleteLostReason;
    const result = await deleteFn(id);

    if (!result.success) {
      setError(result.error || 'Failed to delete reason');
    }

    setIsLoading(false);
  };

  const startEditing = (reason: Reason) => {
    setEditingId(reason.id);
    setEditName(reason.name);
    setEditCategory(reason.category || '');
    setIsAdding(false);
    setError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName('');
    setEditCategory('');
    setError(null);
  };

  const startAdding = () => {
    setIsAdding(true);
    setEditingId(null);
    setNewName('');
    setNewCategory('');
    setError(null);
  };

  const cancelAdding = () => {
    setIsAdding(false);
    setNewName('');
    setNewCategory('');
    setError(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
              Manage Deal Reasons
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Configure reasons for won and lost deals
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-200 dark:border-zinc-800">
          <button
            onClick={() => {
              setActiveTab('won');
              cancelEditing();
              cancelAdding();
            }}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'won'
                ? 'text-green-600 dark:text-green-400 border-b-2 border-green-500 bg-green-50 dark:bg-green-950/20'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800'
            }`}
          >
            <Trophy className="w-4 h-4" />
            Won Reasons ({wonReasons.length})
          </button>
          <button
            onClick={() => {
              setActiveTab('lost');
              cancelEditing();
              cancelAdding();
            }}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'lost'
                ? 'text-red-600 dark:text-red-400 border-b-2 border-red-500 bg-red-50 dark:bg-red-950/20'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800'
            }`}
          >
            <XCircle className="w-4 h-4" />
            Lost Reasons ({lostReasons.length})
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Add New Button */}
          {!isAdding && !editingId && (
            <button
              onClick={startAdding}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 mb-4 border-2 border-dashed rounded-lg font-medium transition-colors ${
                activeTab === 'won'
                  ? 'border-green-300 dark:border-green-800 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/20'
                  : 'border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20'
              }`}
            >
              <Plus className="w-4 h-4" />
              Add {activeTab === 'won' ? 'Won' : 'Lost'} Reason
            </button>
          )}

          {/* Add Form */}
          {isAdding && (
            <div className={`p-4 mb-4 rounded-lg border-2 ${
              activeTab === 'won'
                ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800'
            }`}>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Reason Name *
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Better pricing"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Category (optional)
                  </label>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="e.g., Pricing, Product, Relationship"
                    list="categories"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <datalist id="categories">
                    {categories.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={handleCreate}
                    disabled={isLoading}
                    className={`flex-1 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 ${
                      activeTab === 'won'
                        ? 'bg-green-600 hover:bg-green-700'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                    ) : (
                      'Add Reason'
                    )}
                  </button>
                  <button
                    onClick={cancelAdding}
                    disabled={isLoading}
                    className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Reasons List */}
          <div className="space-y-2">
            {reasons.length === 0 ? (
              <div className="text-center py-8 text-zinc-500">
                No {activeTab} reasons yet. Click the button above to add one.
              </div>
            ) : (
              reasons.map((reason) => (
                <div
                  key={reason.id}
                  className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700"
                >
                  {editingId === reason.id ? (
                    <div className="space-y-3">
                      <div>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                          autoFocus
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          placeholder="Category (optional)"
                          list="categories"
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdate(reason.id)}
                          disabled={isLoading}
                          className="px-3 py-1.5 text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            'Save'
                          )}
                        </button>
                        <button
                          onClick={cancelEditing}
                          disabled={isLoading}
                          className="px-3 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          activeTab === 'won'
                            ? 'bg-green-100 dark:bg-green-950/30'
                            : 'bg-red-100 dark:bg-red-950/30'
                        }`}>
                          {activeTab === 'won' ? (
                            <Trophy className="w-4 h-4 text-green-600 dark:text-green-400" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-zinc-900 dark:text-zinc-100">
                            {reason.name}
                          </div>
                          {reason.category && (
                            <div className="flex items-center gap-1 text-xs text-zinc-500">
                              <Tag className="w-3 h-3" />
                              {reason.category}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditing(reason)}
                          className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
                        </button>
                        <button
                          onClick={() => handleDelete(reason.id, reason.name)}
                          className="p-2 hover:bg-red-100 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end p-6 border-t border-zinc-200 dark:border-zinc-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
