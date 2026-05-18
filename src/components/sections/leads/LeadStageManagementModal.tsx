'use client';

import { useState, useEffect } from 'react';
import { X, Plus, GripVertical, Trash2, Trophy, Pencil, Check } from 'lucide-react';
import type { LeadStage } from './types';

interface LeadStageManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  stages: LeadStage[];
  onCreateStage: (data: { name: string; color: string; isConvertible?: boolean }) => Promise<void>;
  onUpdateStage: (id: string, data: { name?: string; color?: string; isConvertible?: boolean }) => Promise<void>;
  onDeleteStage: (id: string) => Promise<void>;
  onReorderStages: (stageIds: string[]) => Promise<void>;
}

const STAGE_COLORS = [
  '#6b7280', '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899',
];

export function LeadStageManagementModal({
  isOpen,
  onClose,
  stages,
  onCreateStage,
  onUpdateStage,
  onDeleteStage,
  onReorderStages,
}: LeadStageManagementModalProps) {
  const [newStageName, setNewStageName] = useState('');
  const [newStageColor, setNewStageColor] = useState(STAGE_COLORS[0]);
  const [newStageConvertible, setNewStageConvertible] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');
  const [editConvertible, setEditConvertible] = useState(false);
  const [draggedStageId, setDraggedStageId] = useState<string | null>(null);
  const [localStages, setLocalStages] = useState<LeadStage[]>(stages);

  useEffect(() => {
    setLocalStages(stages);
  }, [stages]);

  if (!isOpen) return null;

  const sortedStages = [...localStages].sort((a, b) => a.order - b.order);

  const handleCreate = async () => {
    if (!newStageName.trim()) return;
    setCreating(true);
    try {
      await onCreateStage({
        name: newStageName.trim(),
        color: newStageColor,
        isConvertible: newStageConvertible,
      });
      setNewStageName('');
      setNewStageColor(STAGE_COLORS[0]);
      setNewStageConvertible(false);
    } finally {
      setCreating(false);
    }
  };

  const handleStartEdit = (stage: LeadStage) => {
    setEditingId(stage.id);
    setEditName(stage.name);
    setEditColor(stage.color || STAGE_COLORS[0]);
    setEditConvertible(stage.isConvertible);
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editName.trim()) return;
    await onUpdateStage(editingId, {
      name: editName.trim(),
      color: editColor,
      isConvertible: editConvertible,
    });
    setEditingId(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditColor('');
    setEditConvertible(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this stage? This cannot be undone.')) return;
    await onDeleteStage(id);
  };

  const handleDragStart = (stageId: string) => {
    setDraggedStageId(stageId);
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedStageId || draggedStageId === targetId) return;

    const draggedIndex = sortedStages.findIndex(s => s.id === draggedStageId);
    const targetIndex = sortedStages.findIndex(s => s.id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const newStages = [...sortedStages];
    const [removed] = newStages.splice(draggedIndex, 1);
    newStages.splice(targetIndex, 0, removed);

    const updatedStages = newStages.map((stage, index) => ({
      ...stage,
      order: index,
    }));

    setLocalStages(updatedStages);
  };

  const handleDragEnd = async () => {
    if (draggedStageId) {
      const stageIds = sortedStages.map(s => s.id);
      await onReorderStages(stageIds);
    }
    setDraggedStageId(null);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-700">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Manage Lead Stages
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {sortedStages.map((stage) => (
              <div
                key={stage.id}
                draggable={editingId !== stage.id}
                onDragStart={() => handleDragStart(stage.id)}
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragEnd={handleDragEnd}
                className={`flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 ${
                  draggedStageId === stage.id ? 'opacity-50' : ''
                }`}
              >
                <div className="cursor-grab active:cursor-grabbing">
                  <GripVertical className="w-4 h-4 text-zinc-400" />
                </div>

                <div
                  className="w-4 h-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: editingId === stage.id ? editColor : stage.color || STAGE_COLORS[0] }}
                />

                {editingId === stage.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 px-2 py-1 text-sm border border-zinc-300 dark:border-zinc-600 rounded bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                      autoFocus
                    />
                    <select
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value)}
                      className="px-2 py-1 text-sm border border-zinc-300 dark:border-zinc-600 rounded bg-white dark:bg-zinc-900"
                    >
                      {STAGE_COLORS.map((color) => (
                        <option key={color} value={color} style={{ backgroundColor: color }}>
                          {color}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={editConvertible}
                        onChange={(e) => setEditConvertible(e.target.checked)}
                        className="w-3 h-3"
                      />
                      <Trophy className="w-3 h-3 text-amber-500" />
                    </label>
                    <button
                      onClick={handleSaveEdit}
                      className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-950 rounded"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {stage.name}
                    </span>

                    {stage.isConvertible && (
                      <span title="Convertible to Deal">
                        <Trophy className="w-4 h-4 text-amber-500" />
                      </span>
                    )}

                    {stage.isDefault && (
                      <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded">
                        Default
                      </span>
                    )}

                    {stage._count?.leads !== undefined && stage._count.leads > 0 && (
                      <span className="text-xs text-zinc-500">
                        {stage._count.leads} lead{stage._count.leads !== 1 ? 's' : ''}
                      </span>
                    )}

                    <button
                      onClick={() => handleStartEdit(stage)}
                      className="p-1 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    {!stage.isDefault && (
                      <button
                        onClick={() => handleDelete(stage.id)}
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 rounded disabled:opacity-50"
                        title={stage._count?.leads ? 'Cannot delete stage with leads' : 'Delete stage'}
                        disabled={Boolean(stage._count?.leads)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
            <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-3">
              Add New Stage
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={newStageName}
                onChange={(e) => setNewStageName(e.target.value)}
                placeholder="Stage name..."
                className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />

              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500">Color:</span>
                <div className="flex gap-1">
                  {STAGE_COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => setNewStageColor(color)}
                      className={`w-5 h-5 rounded-full border-2 ${
                        newStageColor === color ? 'border-zinc-900 dark:border-white' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <input
                  type="checkbox"
                  checked={newStageConvertible}
                  onChange={(e) => setNewStageConvertible(e.target.checked)}
                  className="w-4 h-4 text-orange-500 rounded"
                />
                <Trophy className="w-4 h-4 text-amber-500" />
                Convertible
              </label>

              <button
                onClick={handleCreate}
                disabled={!newStageName.trim() || creating}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white rounded-lg font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                {creating ? 'Adding...' : 'Add Stage'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-4 border-t border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
          <p className="text-xs text-zinc-500">
            Drag stages to reorder. Convertible stages show &ldquo;Convert to Deal&rdquo; button.
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-zinc-700 dark:text-zinc-300 rounded-lg font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
