'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  BookOpen,
  Settings,
  ChevronLeft,
  MoreHorizontal,
  Copy,
  Trash2,
  Edit,
  Play,
  Pause,
  GripVertical,
  Clock,
  CheckCircle2,
  ArrowRight,
  X,
  FileText,
} from 'lucide-react';
import {
  createPlaybook,
  updatePlaybook,
  deletePlaybook,
  clonePlaybook,
  addStageConfig,
  removeStageConfig,
  addStep,
  updateStep,
  removeStep,
  type Playbook,
  type PlaybookStageConfig,
  type PlaybookStep,
  type TaskTemplate,
} from './actions';

interface DealStage {
  id: string;
  name: string;
  color: string;
  probability: number;
  order: number;
}

interface PlaybooksClientProps {
  playbooks: Playbook[];
  dealStages: DealStage[];
  taskTemplates: TaskTemplate[];
}

function formatDueOffset(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min${minutes !== 1 ? 's' : ''}`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) {
    return `${hours} hr${hours !== 1 ? 's' : ''}`;
  }
  return `${hours}h ${remainingMinutes}m`;
}

export function PlaybooksClient({
  playbooks: initialPlaybooks,
  dealStages,
  taskTemplates,
}: PlaybooksClientProps) {
  const [playbooks, setPlaybooks] = useState(initialPlaybooks);
  const [selectedPlaybook, setSelectedPlaybook] = useState<Playbook | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPlaybook, setEditingPlaybook] = useState<Playbook | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // Create/Edit form state
  const [formData, setFormData] = useState({ name: '', description: '' });

  // Add stage modal state
  const [isAddStageModalOpen, setIsAddStageModalOpen] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState('');

  // Add step modal state
  const [isAddStepModalOpen, setIsAddStepModalOpen] = useState(false);
  const [addingStepToConfig, setAddingStepToConfig] = useState<string | null>(null);
  const [stepFormData, setStepFormData] = useState({
    taskTemplateId: '',
    dueOffsetHours: 1,
    dueOffsetMinutes: 0,
    relativeTo: 'STAGE_ENTRY' as 'STAGE_ENTRY' | 'PREVIOUS_STEP',
  });

  const handleCreatePlaybook = async () => {
    if (!formData.name.trim()) return;
    setIsLoading(true);
    const result = await createPlaybook({
      name: formData.name,
      description: formData.description || undefined,
    });
    if (result.success && result.data) {
      setPlaybooks([...playbooks, result.data]);
      setIsCreateModalOpen(false);
      setFormData({ name: '', description: '' });
    }
    setIsLoading(false);
  };

  const handleUpdatePlaybook = async () => {
    if (!editingPlaybook || !formData.name.trim()) return;
    setIsLoading(true);
    const result = await updatePlaybook(editingPlaybook.id, {
      name: formData.name,
      description: formData.description || undefined,
    });
    if (result.success && result.data) {
      setPlaybooks(playbooks.map((p) => (p.id === result.data!.id ? result.data! : p)));
      if (selectedPlaybook?.id === result.data.id) {
        setSelectedPlaybook(result.data);
      }
      setIsEditModalOpen(false);
      setEditingPlaybook(null);
      setFormData({ name: '', description: '' });
    }
    setIsLoading(false);
  };

  const handleDeletePlaybook = async (id: string) => {
    if (!confirm('Are you sure you want to delete this playbook?')) return;
    setIsLoading(true);
    const result = await deletePlaybook(id);
    if (result.success) {
      setPlaybooks(playbooks.filter((p) => p.id !== id));
      if (selectedPlaybook?.id === id) {
        setSelectedPlaybook(null);
      }
    }
    setIsLoading(false);
    setOpenDropdown(null);
  };

  const handleClonePlaybook = async (playbook: Playbook) => {
    const newName = prompt('Enter name for cloned playbook:', `${playbook.name} (Copy)`);
    if (!newName) return;
    setIsLoading(true);
    const result = await clonePlaybook(playbook.id, newName);
    if (result.success && result.data) {
      setPlaybooks([...playbooks, result.data]);
    }
    setIsLoading(false);
    setOpenDropdown(null);
  };

  const handleToggleActive = async (playbook: Playbook) => {
    setIsLoading(true);
    const result = await updatePlaybook(playbook.id, { isActive: !playbook.isActive });
    if (result.success && result.data) {
      setPlaybooks(playbooks.map((p) => (p.id === result.data!.id ? result.data! : p)));
      if (selectedPlaybook?.id === result.data.id) {
        setSelectedPlaybook(result.data);
      }
    }
    setIsLoading(false);
    setOpenDropdown(null);
  };

  const handleAddStage = async () => {
    if (!selectedPlaybook || !selectedStageId) return;
    setIsLoading(true);
    const order = selectedPlaybook.stageConfigs?.length || 0;
    const result = await addStageConfig(selectedPlaybook.id, {
      dealStageId: selectedStageId,
      order,
    });
    if (result.success && result.data) {
      const updatedPlaybook = {
        ...selectedPlaybook,
        stageConfigs: [...selectedPlaybook.stageConfigs, result.data],
      };
      setSelectedPlaybook(updatedPlaybook);
      setPlaybooks(playbooks.map((p) => (p.id === updatedPlaybook.id ? updatedPlaybook : p)));
      setIsAddStageModalOpen(false);
      setSelectedStageId('');
    }
    setIsLoading(false);
  };

  const handleRemoveStage = async (configId: string) => {
    if (!selectedPlaybook) return;
    if (!confirm('Remove this stage and all its steps?')) return;
    setIsLoading(true);
    const result = await removeStageConfig(configId);
    if (result.success) {
      const updatedPlaybook = {
        ...selectedPlaybook,
        stageConfigs: (selectedPlaybook.stageConfigs || []).filter((c) => c.id !== configId),
      };
      setSelectedPlaybook(updatedPlaybook);
      setPlaybooks(playbooks.map((p) => (p.id === updatedPlaybook.id ? updatedPlaybook : p)));
    }
    setIsLoading(false);
  };

  const handleAddStep = async () => {
    if (!addingStepToConfig || !stepFormData.taskTemplateId) return;
    const config = selectedPlaybook?.stageConfigs?.find((c) => c.id === addingStepToConfig);
    if (!config) return;

    setIsLoading(true);
    const order = config.steps?.length || 0;
    const totalMinutes = stepFormData.dueOffsetHours * 60 + stepFormData.dueOffsetMinutes;
    const result = await addStep(addingStepToConfig, {
      taskTemplateId: stepFormData.taskTemplateId,
      dueOffsetMinutes: totalMinutes,
      relativeTo: stepFormData.relativeTo,
      order,
    });
    if (result.success && result.data && selectedPlaybook) {
      const updatedPlaybook = {
        ...selectedPlaybook,
        stageConfigs: (selectedPlaybook.stageConfigs || []).map((c) =>
          c.id === addingStepToConfig ? { ...c, steps: [...(c.steps || []), result.data!] } : c
        ),
      };
      setSelectedPlaybook(updatedPlaybook);
      setPlaybooks(playbooks.map((p) => (p.id === updatedPlaybook.id ? updatedPlaybook : p)));
      setIsAddStepModalOpen(false);
      setAddingStepToConfig(null);
      setStepFormData({ taskTemplateId: '', dueOffsetHours: 1, dueOffsetMinutes: 0, relativeTo: 'STAGE_ENTRY' });
    }
    setIsLoading(false);
  };

  const handleRemoveStep = async (stepId: string, configId: string) => {
    if (!selectedPlaybook) return;
    setIsLoading(true);
    const result = await removeStep(stepId);
    if (result.success) {
      const updatedPlaybook = {
        ...selectedPlaybook,
        stageConfigs: (selectedPlaybook.stageConfigs || []).map((c) =>
          c.id === configId ? { ...c, steps: (c.steps || []).filter((s) => s.id !== stepId) } : c
        ),
      };
      setSelectedPlaybook(updatedPlaybook);
      setPlaybooks(playbooks.map((p) => (p.id === updatedPlaybook.id ? updatedPlaybook : p)));
    }
    setIsLoading(false);
  };

  const availableStages = dealStages.filter(
    (stage) => !selectedPlaybook?.stageConfigs?.some((c) => c.dealStageId === stage.id)
  );

  // Render list view
  if (!selectedPlaybook) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        {/* Header */}
        <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
          <div className="max-w-5xl mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Playbooks</h1>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                  Automate task sequences for each deal stage
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/settings/automation/task-templates"
                  className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  Task Templates
                </Link>
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  New Playbook
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Playbook Grid */}
        <div className="max-w-5xl mx-auto px-6 py-6">
          {playbooks.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-orange-600 dark:text-orange-400" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                No Playbooks Yet
              </h3>
              <p className="text-zinc-600 dark:text-zinc-400 mb-6">
                Create your first playbook to automate task sequences for deal stages
              </p>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create Playbook
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {playbooks.map((playbook) => (
                <div
                  key={playbook.id}
                  className={`bg-white dark:bg-zinc-900 border rounded-xl p-5 cursor-pointer hover:border-orange-300 dark:hover:border-orange-700 transition-colors ${
                    playbook.isActive
                      ? 'border-zinc-200 dark:border-zinc-800'
                      : 'border-zinc-200 dark:border-zinc-800 opacity-60'
                  }`}
                  onClick={() => setSelectedPlaybook(playbook)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          playbook.isActive
                            ? 'bg-orange-100 dark:bg-orange-950/30'
                            : 'bg-zinc-100 dark:bg-zinc-800'
                        }`}
                      >
                        <BookOpen
                          className={`w-4 h-4 ${
                            playbook.isActive
                              ? 'text-orange-600 dark:text-orange-400'
                              : 'text-zinc-400'
                          }`}
                        />
                      </div>
                      {!playbook.isActive && (
                        <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 text-xs rounded-full">
                          Inactive
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdown(openDropdown === playbook.id ? null : playbook.id);
                        }}
                        className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded"
                      >
                        <MoreHorizontal className="w-4 h-4 text-zinc-400" />
                      </button>
                      {openDropdown === playbook.id && (
                        <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg z-10">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingPlaybook(playbook);
                              setFormData({
                                name: playbook.name,
                                description: playbook.description || '',
                              });
                              setIsEditModalOpen(true);
                              setOpenDropdown(null);
                            }}
                            className="w-full px-4 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleActive(playbook);
                            }}
                            className="w-full px-4 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                          >
                            {playbook.isActive ? (
                              <>
                                <Pause className="w-4 h-4" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <Play className="w-4 h-4" />
                                Activate
                              </>
                            )}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClonePlaybook(playbook);
                            }}
                            className="w-full px-4 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                          >
                            <Copy className="w-4 h-4" />
                            Clone
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePlaybook(playbook.id);
                            }}
                            className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center gap-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                    {playbook.name}
                  </h3>
                  {playbook.description && (
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 line-clamp-2">
                      {playbook.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-zinc-500">
                    <span>{playbook.stageConfigs?.length || 0} stages</span>
                    <span>
                      {playbook.stageConfigs?.reduce((acc, c) => acc + (c.steps?.length || 0), 0) || 0} steps
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create Modal */}
        {isCreateModalOpen && (
          <Modal
            title="Create Playbook"
            onClose={() => {
              setIsCreateModalOpen(false);
              setFormData({ name: '', description: '' });
            }}
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                  placeholder="e.g., Enterprise Sales Process"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                  rows={3}
                  placeholder="Describe this playbook..."
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setFormData({ name: '', description: '' });
                  }}
                  className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreatePlaybook}
                  disabled={isLoading || !formData.name.trim()}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
                >
                  {isLoading ? 'Creating...' : 'Create Playbook'}
                </button>
              </div>
            </div>
          </Modal>
        )}

        {/* Edit Modal */}
        {isEditModalOpen && editingPlaybook && (
          <Modal
            title="Edit Playbook"
            onClose={() => {
              setIsEditModalOpen(false);
              setEditingPlaybook(null);
              setFormData({ name: '', description: '' });
            }}
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingPlaybook(null);
                    setFormData({ name: '', description: '' });
                  }}
                  className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdatePlaybook}
                  disabled={isLoading || !formData.name.trim()}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
                >
                  {isLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  // Render detail view
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedPlaybook(null)}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
            </button>
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                  {selectedPlaybook.name}
                </h1>
                <span
                  className={`px-2 py-0.5 text-xs rounded-full ${
                    selectedPlaybook.isActive
                      ? 'bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                  }`}
                >
                  {selectedPlaybook.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {selectedPlaybook.description && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                  {selectedPlaybook.description}
                </p>
              )}
            </div>
            <button
              onClick={() => {
                setEditingPlaybook(selectedPlaybook);
                setFormData({
                  name: selectedPlaybook.name,
                  description: selectedPlaybook.description || '',
                });
                setIsEditModalOpen(true);
              }}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              <Settings className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Stage Configs */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="space-y-4">
          {!selectedPlaybook.stageConfigs?.length ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center">
              <p className="text-zinc-600 dark:text-zinc-400 mb-4">
                No stages configured yet. Add a deal stage to start building your playbook.
              </p>
              <button
                onClick={() => setIsAddStageModalOpen(true)}
                disabled={availableStages.length === 0}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Stage
              </button>
            </div>
          ) : (
            <>
              {(selectedPlaybook.stageConfigs || [])
                .sort((a, b) => a.order - b.order)
                .map((config, index) => (
                  <div
                    key={config.id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden"
                  >
                    {/* Stage Header */}
                    <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: config.dealStage.color }}
                        />
                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {config.dealStage.name}
                        </h3>
                        <span className="text-xs text-zinc-500">
                          {config.dealStage.probability}% probability
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setAddingStepToConfig(config.id);
                            setIsAddStepModalOpen(true);
                          }}
                          className="px-3 py-1.5 text-sm text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg flex items-center gap-1"
                        >
                          <Plus className="w-4 h-4" />
                          Add Step
                        </button>
                        <button
                          onClick={() => handleRemoveStage(config.id)}
                          className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Steps */}
                    <div className="p-4">
                      {config.steps.length === 0 ? (
                        <p className="text-sm text-zinc-500 text-center py-4">
                          No steps yet. Add a task step for this stage.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {config.steps
                            .sort((a, b) => a.order - b.order)
                            .map((step, stepIndex) => (
                              <div
                                key={step.id}
                                className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg group"
                              >
                                <GripVertical className="w-4 h-4 text-zinc-300 dark:text-zinc-600 cursor-grab" />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-zinc-400" />
                                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                      {step.taskTemplate.title}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 text-xs rounded ${
                                        step.taskTemplate.defaultPriority === 'HIGH'
                                          ? 'bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400'
                                          : step.taskTemplate.defaultPriority === 'MEDIUM'
                                            ? 'bg-yellow-100 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400'
                                            : 'bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400'
                                      }`}
                                    >
                                      {step.taskTemplate.defaultPriority}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-1 text-xs text-zinc-500">
                                    <Clock className="w-3 h-3" />
                                    <span>
                                      Due: +{formatDueOffset(step.dueOffsetMinutes)}{' '}
                                      from{' '}
                                      {step.relativeTo === 'STAGE_ENTRY'
                                        ? 'stage entry'
                                        : 'previous step'}
                                    </span>
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleRemoveStep(step.id, config.id)}
                                  className="p-1 text-zinc-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Arrow to next stage */}
                    {index < (selectedPlaybook.stageConfigs?.length || 0) - 1 && (
                      <div className="flex justify-center -mb-2 relative z-10">
                        <ArrowRight className="w-5 h-5 text-zinc-300 dark:text-zinc-600 rotate-90" />
                      </div>
                    )}
                  </div>
                ))}

              {availableStages.length > 0 && (
                <button
                  onClick={() => setIsAddStageModalOpen(true)}
                  className="w-full p-4 border-2 border-dashed border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Another Stage
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Add Stage Modal */}
      {isAddStageModalOpen && (
        <Modal title="Add Stage" onClose={() => setIsAddStageModalOpen(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Select Deal Stage
              </label>
              <div className="space-y-2">
                {availableStages.map((stage) => (
                  <label
                    key={stage.id}
                    className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedStageId === stage.id
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/20'
                        : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="stage"
                      value={stage.id}
                      checked={selectedStageId === stage.id}
                      onChange={(e) => setSelectedStageId(e.target.value)}
                      className="sr-only"
                    />
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: stage.color }}
                    />
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                      {stage.name}
                    </span>
                    <span className="text-xs text-zinc-500 ml-auto">
                      {stage.probability}%
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                onClick={() => setIsAddStageModalOpen(false)}
                className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleAddStage}
                disabled={isLoading || !selectedStageId}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
              >
                {isLoading ? 'Adding...' : 'Add Stage'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add Step Modal */}
      {isAddStepModalOpen && (
        <Modal title="Add Step" onClose={() => setIsAddStepModalOpen(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Task Template
              </label>
              {taskTemplates.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  No task templates available. Create a task template first.
                </p>
              ) : (
                <select
                  value={stepFormData.taskTemplateId}
                  onChange={(e) =>
                    setStepFormData({ ...stepFormData, taskTemplateId: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                >
                  <option value="">Select a template...</option>
                  {taskTemplates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Due After
              </label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <input
                    type="number"
                    min="0"
                    value={stepFormData.dueOffsetHours}
                    onChange={(e) =>
                      setStepFormData({ ...stepFormData, dueOffsetHours: parseInt(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                  />
                  <p className="text-xs text-zinc-500 mt-1">Hours</p>
                </div>
                <div className="flex-1">
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={stepFormData.dueOffsetMinutes}
                    onChange={(e) =>
                      setStepFormData({ ...stepFormData, dueOffsetMinutes: Math.min(59, parseInt(e.target.value) || 0) })
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                  />
                  <p className="text-xs text-zinc-500 mt-1">Minutes</p>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Relative To
              </label>
              <select
                value={stepFormData.relativeTo}
                onChange={(e) =>
                  setStepFormData({
                    ...stepFormData,
                    relativeTo: e.target.value as 'STAGE_ENTRY' | 'PREVIOUS_STEP',
                  })
                }
                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
              >
                <option value="STAGE_ENTRY">Stage Entry</option>
                <option value="PREVIOUS_STEP">Previous Step Completion</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                onClick={() => {
                  setIsAddStepModalOpen(false);
                  setAddingStepToConfig(null);
                  setStepFormData({
                    taskTemplateId: '',
                    dueOffsetHours: 1,
                    dueOffsetMinutes: 0,
                    relativeTo: 'STAGE_ENTRY',
                  });
                }}
                className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleAddStep}
                disabled={isLoading || !stepFormData.taskTemplateId}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
              >
                {isLoading ? 'Adding...' : 'Add Step'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Modal (reused from list view) */}
      {isEditModalOpen && editingPlaybook && (
        <Modal
          title="Edit Playbook"
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingPlaybook(null);
            setFormData({ name: '', description: '' });
          }}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingPlaybook(null);
                  setFormData({ name: '', description: '' });
                }}
                className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdatePlaybook}
                disabled={isLoading || !formData.name.trim()}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
              >
                {isLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Modal component
function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded"
          >
            <X className="w-5 h-5 text-zinc-400" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
