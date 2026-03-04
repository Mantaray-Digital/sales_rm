'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Plus,
  Trash2,
  GripVertical,
  Loader2,
  AlertCircle,
  Star,
} from 'lucide-react';

interface Stage {
  id: string;
  name: string;
  probability: number;
  color: string;
  order: number;
  isDefault?: boolean;
}

interface StageManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  stages: Stage[];
  onCreateStage: (data: {
    name: string;
    probability: number;
    color: string;
  }) => Promise<{ success: boolean; error?: string }>;
  onUpdateStage: (
    id: string,
    data: { name?: string; probability?: number; color?: string; order?: number }
  ) => Promise<{ success: boolean; error?: string }>;
  onDeleteStage: (id: string) => Promise<{ success: boolean; error?: string }>;
  onSetDefaultStage?: (id: string) => Promise<{ success: boolean; error?: string }>;
  onReorderStages?: (stages: { id: string; order: number }[]) => Promise<{ success: boolean; error?: string }>;
}

const STAGE_COLORS = [
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#ef4444', // Red
  '#f97316', // Orange
  '#eab308', // Yellow
  '#22c55e', // Green
  '#14b8a6', // Teal
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
];

export function StageManagementModal({
  isOpen,
  onClose,
  stages,
  onCreateStage,
  onUpdateStage,
  onDeleteStage,
  onSetDefaultStage,
  onReorderStages,
}: StageManagementModalProps) {
  const [localStages, setLocalStages] = useState<Stage[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newStage, setNewStage] = useState({
    name: '',
    probability: 50,
    color: STAGE_COLORS[0],
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  useEffect(() => {
    setLocalStages([...stages].sort((a, b) => a.order - b.order));
  }, [stages]);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (draggedId && draggedId !== id) {
      setDragOverId(id);
    }
  };

  const handleDragLeave = () => {
    setDragOverId(null);
  };

  const handleDrop = async (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const draggedIndex = localStages.findIndex((s) => s.id === draggedId);
    const targetIndex = localStages.findIndex((s) => s.id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    // Reorder locally first for immediate feedback
    const newStages = [...localStages];
    const [removed] = newStages.splice(draggedIndex, 1);
    newStages.splice(targetIndex, 0, removed);

    // Update order values
    const reordered = newStages.map((stage, index) => ({
      ...stage,
      order: index,
    }));

    setLocalStages(reordered);
    setDraggedId(null);
    setDragOverId(null);

    // Save the new order to backend using bulk reorder
    try {
      if (onReorderStages) {
        const stageOrders = reordered.map((s) => ({ id: s.id, order: s.order }));
        const result = await onReorderStages(stageOrders);
        if (!result.success) {
          setError(result.error || 'Failed to reorder stages');
          setLocalStages([...stages].sort((a, b) => a.order - b.order));
        }
      } else {
        // Fallback to single update if bulk reorder not available
        await onUpdateStage(draggedId, { order: targetIndex });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to reorder stages');
      // Revert on error
      setLocalStages([...stages].sort((a, b) => a.order - b.order));
    }
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleCreateStage = async () => {
    if (!newStage.name.trim()) {
      setError('Stage name is required');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await onCreateStage(newStage);
      if (result.success) {
        setNewStage({ name: '', probability: 50, color: STAGE_COLORS[0] });
        setIsCreating(false);
      } else {
        setError(result.error || 'Failed to create stage');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStage = async (id: string, updates: Partial<Stage>) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await onUpdateStage(id, updates);
      if (result.success) {
        setEditingId(null);
      } else {
        setError(result.error || 'Failed to update stage');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStage = async (id: string) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await onDeleteStage(id);
      if (!result.success) {
        setError(result.error || 'Failed to delete stage');
      }
      setDeleteConfirm(null);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    if (!onSetDefaultStage) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await onSetDefaultStage(id);
      if (!result.success) {
        setError(result.error || 'Failed to set default stage');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLocalUpdate = (id: string, field: string, value: any) => {
    setLocalStages((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
              <Settings className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                Manage Pipeline Stages
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Configure your deal pipeline stages
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Info about default stage */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-lg">
            <p className="text-sm text-amber-800 dark:text-amber-200">
              <Star className="w-4 h-4 inline mr-1 fill-amber-500 text-amber-500" />
              The default stage is where deals go when their stage is deleted. Click the star to set a default.
            </p>
          </div>

          {/* Error message */}
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {/* Stages list */}
          <div className="space-y-2">
            {localStages.map((stage) => (
              <div
                key={stage.id}
                draggable
                onDragStart={(e) => handleDragStart(e, stage.id)}
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, stage.id)}
                onDragEnd={handleDragEnd}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                  draggedId === stage.id
                    ? 'opacity-50 scale-95'
                    : dragOverId === stage.id
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/20'
                    : stage.isDefault
                    ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
                    : 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700'
                }`}
              >
                <GripVertical className="w-4 h-4 text-zinc-400 cursor-grab active:cursor-grabbing" />

                {/* Default star */}
                <button
                  onClick={() => handleSetDefault(stage.id)}
                  disabled={stage.isDefault || isSubmitting}
                  className={`p-1 rounded transition-colors ${
                    stage.isDefault
                      ? 'text-amber-500 cursor-default'
                      : 'text-zinc-300 hover:text-amber-500 dark:text-zinc-600 dark:hover:text-amber-500'
                  }`}
                  title={stage.isDefault ? 'Default stage' : 'Set as default stage'}
                >
                  <Star
                    className={`w-4 h-4 ${stage.isDefault ? 'fill-amber-500' : ''}`}
                  />
                </button>

                {/* Color */}
                <div className="relative">
                  <button
                    className="w-6 h-6 rounded-full border-2 border-white dark:border-zinc-700 shadow-sm"
                    style={{ backgroundColor: stage.color }}
                    onClick={() =>
                      setEditingId(editingId === stage.id ? null : stage.id)
                    }
                  />
                  {editingId === stage.id && (
                    <div className="absolute top-8 left-0 z-10 p-2 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 grid grid-cols-5 gap-1">
                      {STAGE_COLORS.map((color) => (
                        <button
                          key={color}
                          className={`w-6 h-6 rounded-full ${
                            stage.color === color
                              ? 'ring-2 ring-offset-2 ring-orange-500'
                              : ''
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => {
                            handleLocalUpdate(stage.id, 'color', color);
                            handleUpdateStage(stage.id, { color });
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Name */}
                <input
                  type="text"
                  value={stage.name}
                  onChange={(e) =>
                    handleLocalUpdate(stage.id, 'name', e.target.value)
                  }
                  onBlur={() => {
                    if (stage.name !== stages.find((s) => s.id === stage.id)?.name) {
                      handleUpdateStage(stage.id, { name: stage.name });
                    }
                  }}
                  className="flex-1 px-2 py-1 bg-transparent border-0 focus:outline-none focus:ring-2 focus:ring-orange-500 rounded text-zinc-900 dark:text-zinc-100 font-medium"
                />

                {/* Default badge */}
                {stage.isDefault && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 rounded">
                    Default
                  </span>
                )}

                {/* Probability */}
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={stage.probability}
                    onChange={(e) =>
                      handleLocalUpdate(
                        stage.id,
                        'probability',
                        parseInt(e.target.value) || 0
                      )
                    }
                    onBlur={() => {
                      const original = stages.find((s) => s.id === stage.id);
                      if (original && stage.probability !== original.probability) {
                        handleUpdateStage(stage.id, {
                          probability: stage.probability,
                        });
                      }
                    }}
                    className="w-16 px-2 py-1 text-sm bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded text-zinc-900 dark:text-zinc-100 text-center"
                  />
                  <span className="text-sm text-zinc-500">%</span>
                </div>

                {/* Delete */}
                {deleteConfirm === stage.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeleteStage(stage.id)}
                      disabled={isSubmitting}
                      className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(null)}
                      className="px-2 py-1 text-xs bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded hover:bg-zinc-300 dark:hover:bg-zinc-600"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setDeleteConfirm(stage.id)}
                    disabled={localStages.length <= 1 || stage.isDefault}
                    className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title={
                      stage.isDefault
                        ? 'Cannot delete the default stage'
                        : localStages.length <= 1
                        ? 'Cannot delete the last stage'
                        : 'Delete stage (deals will move to default stage)'
                    }
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* New stage form */}
          {isCreating ? (
            <div className="p-4 bg-orange-50 dark:bg-orange-950/20 rounded-lg border border-orange-200 dark:border-orange-900 space-y-4">
              <h3 className="font-medium text-zinc-900 dark:text-zinc-100">
                Add New Stage
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Stage Name
                  </label>
                  <input
                    type="text"
                    value={newStage.name}
                    onChange={(e) =>
                      setNewStage((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g., Negotiation"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Probability %
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={newStage.probability}
                    onChange={(e) =>
                      setNewStage((prev) => ({
                        ...prev,
                        probability: parseInt(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Color
                </label>
                <div className="flex gap-2">
                  {STAGE_COLORS.map((color) => (
                    <button
                      key={color}
                      className={`w-8 h-8 rounded-full ${
                        newStage.color === color
                          ? 'ring-2 ring-offset-2 ring-orange-500'
                          : ''
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() =>
                        setNewStage((prev) => ({ ...prev, color }))
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setNewStage({
                      name: '',
                      probability: 50,
                      color: STAGE_COLORS[0],
                    });
                  }}
                  className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateStage}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-zinc-400 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Stage'
                  )}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setIsCreating(true)}
              className="w-full py-3 border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-500 dark:text-zinc-400 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add New Stage
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-zinc-200 dark:border-zinc-800">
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
