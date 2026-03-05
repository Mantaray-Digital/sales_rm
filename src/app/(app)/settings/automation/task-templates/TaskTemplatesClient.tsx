'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  FileText,
  MoreHorizontal,
  Trash2,
  Edit,
  X,
  Clock,
  Flag,
  ChevronLeft,
} from 'lucide-react';
import {
  createTaskTemplate,
  updateTaskTemplate,
  deleteTaskTemplate,
  type TaskTemplate,
} from './actions';

interface TaskTemplatesClientProps {
  taskTemplates: TaskTemplate[];
}

export function TaskTemplatesClient({
  taskTemplates: initialTemplates,
}: TaskTemplatesClientProps) {
  const [templates, setTemplates] = useState(initialTemplates);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<TaskTemplate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    defaultPriority: 'MEDIUM' as 'HIGH' | 'MEDIUM' | 'LOW',
    defaultDuration: 30,
  });

  const handleCreateTemplate = async () => {
    if (!formData.title.trim()) return;
    setIsLoading(true);
    const result = await createTaskTemplate({
      title: formData.title,
      description: formData.description || undefined,
      defaultPriority: formData.defaultPriority,
      defaultDuration: formData.defaultDuration || undefined,
    });
    if (result.success && result.data) {
      setTemplates([...templates, result.data]);
      setIsCreateModalOpen(false);
      resetForm();
    }
    setIsLoading(false);
  };

  const handleUpdateTemplate = async () => {
    if (!editingTemplate || !formData.title.trim()) return;
    setIsLoading(true);
    const result = await updateTaskTemplate(editingTemplate.id, {
      title: formData.title,
      description: formData.description || undefined,
      defaultPriority: formData.defaultPriority,
      defaultDuration: formData.defaultDuration || undefined,
    });
    if (result.success && result.data) {
      setTemplates(templates.map((t) => (t.id === result.data!.id ? result.data! : t)));
      setIsEditModalOpen(false);
      setEditingTemplate(null);
      resetForm();
    }
    setIsLoading(false);
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task template?')) return;
    setIsLoading(true);
    const result = await deleteTaskTemplate(id);
    if (result.success) {
      setTemplates(templates.filter((t) => t.id !== id));
    }
    setIsLoading(false);
    setOpenDropdown(null);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      defaultPriority: 'MEDIUM',
      defaultDuration: 30,
    });
  };

  const openEditModal = (template: TaskTemplate) => {
    setEditingTemplate(template);
    setFormData({
      title: template.title,
      description: template.description || '',
      defaultPriority: template.defaultPriority,
      defaultDuration: template.defaultDuration || 30,
    });
    setIsEditModalOpen(true);
    setOpenDropdown(null);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400';
      case 'MEDIUM':
        return 'bg-yellow-100 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400';
      case 'LOW':
        return 'bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400';
      default:
        return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400';
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <div className="flex items-center gap-4 mb-4">
            <Link
              href="/settings/automation/playbooks"
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                Task Templates
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Reusable task definitions for playbooks and automation
              </p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              New Template
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        {templates.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
              <FileText className="w-8 h-8 text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              No Task Templates Yet
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400 mb-6">
              Create task templates to use in your playbooks and automation rules
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create Template
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-zinc-50 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Template
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Priority
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Duration
                  </th>
                  <th className="w-12 px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {templates.map((template) => (
                  <tr
                    key={template.id}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                          <FileText className="w-5 h-5 text-zinc-500" />
                        </div>
                        <div>
                          <div className="font-medium text-zinc-900 dark:text-zinc-100">
                            {template.title}
                          </div>
                          {template.description && (
                            <div className="text-sm text-zinc-500 line-clamp-1">
                              {template.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${getPriorityColor(template.defaultPriority)}`}
                      >
                        <Flag className="w-3 h-3" />
                        {template.defaultPriority}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {template.defaultDuration ? (
                        <span className="inline-flex items-center gap-1 text-sm text-zinc-600 dark:text-zinc-400">
                          <Clock className="w-4 h-4" />
                          {template.defaultDuration} min
                        </span>
                      ) : (
                        <span className="text-sm text-zinc-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="relative">
                        <button
                          onClick={() =>
                            setOpenDropdown(openDropdown === template.id ? null : template.id)
                          }
                          className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded transition-colors"
                        >
                          <MoreHorizontal className="w-4 h-4 text-zinc-400" />
                        </button>
                        {openDropdown === template.id && (
                          <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg z-10">
                            <button
                              onClick={() => openEditModal(template)}
                              className="w-full px-4 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                            >
                              <Edit className="w-4 h-4" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteTemplate(template.id)}
                              className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center gap-2"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <Modal
          title="Create Task Template"
          onClose={() => {
            setIsCreateModalOpen(false);
            resetForm();
          }}
        >
          <TemplateForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleCreateTemplate}
            onCancel={() => {
              setIsCreateModalOpen(false);
              resetForm();
            }}
            isLoading={isLoading}
            submitLabel="Create Template"
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && editingTemplate && (
        <Modal
          title="Edit Task Template"
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingTemplate(null);
            resetForm();
          }}
        >
          <TemplateForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleUpdateTemplate}
            onCancel={() => {
              setIsEditModalOpen(false);
              setEditingTemplate(null);
              resetForm();
            }}
            isLoading={isLoading}
            submitLabel="Save Changes"
          />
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

// Template Form component
function TemplateForm({
  formData,
  setFormData,
  onSubmit,
  onCancel,
  isLoading,
  submitLabel,
}: {
  formData: {
    title: string;
    description: string;
    defaultPriority: 'HIGH' | 'MEDIUM' | 'LOW';
    defaultDuration: number;
  };
  setFormData: (data: any) => void;
  onSubmit: () => void;
  onCancel: () => void;
  isLoading: boolean;
  submitLabel: string;
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Title
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
          placeholder="e.g., Send follow-up email"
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
          placeholder="Describe what this task involves..."
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Default Priority
          </label>
          <select
            value={formData.defaultPriority}
            onChange={(e) =>
              setFormData({
                ...formData,
                defaultPriority: e.target.value as 'HIGH' | 'MEDIUM' | 'LOW',
              })
            }
            className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
          >
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Duration (minutes)
          </label>
          <input
            type="number"
            min="1"
            value={formData.defaultDuration}
            onChange={(e) =>
              setFormData({ ...formData, defaultDuration: parseInt(e.target.value) || 0 })
            }
            className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
          />
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-4">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
        >
          Cancel
        </button>
        <button
          onClick={onSubmit}
          disabled={isLoading || !formData.title.trim()}
          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
        >
          {isLoading ? 'Saving...' : submitLabel}
        </button>
      </div>
    </div>
  );
}
