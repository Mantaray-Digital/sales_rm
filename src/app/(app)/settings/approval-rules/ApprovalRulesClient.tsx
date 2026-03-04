'use client';

import { useState } from 'react';
import {
  Plus,
  Shield,
  MoreHorizontal,
  Trash2,
  Edit,
  ToggleLeft,
  ToggleRight,
  X,
  ChevronLeft,
} from 'lucide-react';
import Link from 'next/link';
import {
  createApprovalRule,
  updateApprovalRule,
  deleteApprovalRule,
  toggleApprovalRule,
  type ApprovalRule,
  type ApprovalEntity,
  type ApprovalAction,
  type Team,
} from './actions';

interface ApprovalRulesClientProps {
  rules: ApprovalRule[];
  teams: Team[];
}

const ENTITY_TYPES: { value: ApprovalEntity; label: string }[] = [
  { value: 'DEAL', label: 'Deals' },
  { value: 'CONTACT', label: 'Contacts' },
  { value: 'ACCOUNT', label: 'Accounts' },
  { value: 'ACTIVITY', label: 'Activities' },
];

const ACTION_TYPES: { value: ApprovalAction; label: string }[] = [
  { value: 'CREATE', label: 'Create' },
  { value: 'UPDATE', label: 'Update' },
  { value: 'DELETE', label: 'Delete' },
];

const OPERATORS = [
  { value: 'gt', label: 'Greater than' },
  { value: 'gte', label: 'Greater than or equal' },
  { value: 'lt', label: 'Less than' },
  { value: 'lte', label: 'Less than or equal' },
  { value: 'eq', label: 'Equals' },
  { value: 'ne', label: 'Not equals' },
  { value: 'contains', label: 'Contains' },
];

const COMMON_FIELDS: Record<ApprovalEntity, { value: string; label: string }[]> = {
  DEAL: [
    { value: 'value', label: 'Deal Value' },
    { value: 'probability', label: 'Probability' },
  ],
  CONTACT: [
    { value: 'status', label: 'Status' },
  ],
  ACCOUNT: [
    { value: 'healthScore', label: 'Health Score' },
  ],
  ACTIVITY: [
    { value: 'type', label: 'Activity Type' },
    { value: 'duration', label: 'Duration' },
  ],
};

export function ApprovalRulesClient({
  rules: initialRules,
  teams,
}: ApprovalRulesClientProps) {
  const [rules, setRules] = useState(initialRules);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ApprovalRule | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    entityType: 'DEAL' as ApprovalEntity,
    actionType: 'CREATE' as ApprovalAction,
    teamId: '',
    hasCondition: false,
    conditionField: '',
    conditionOperator: 'gt',
    conditionValue: '',
  });

  const resetForm = () => {
    setFormData({
      name: '',
      entityType: 'DEAL',
      actionType: 'CREATE',
      teamId: '',
      hasCondition: false,
      conditionField: '',
      conditionOperator: 'gt',
      conditionValue: '',
    });
  };

  const handleCreateRule = async () => {
    if (!formData.name.trim()) return;
    setIsLoading(true);

    const dto: any = {
      name: formData.name,
      entityType: formData.entityType,
      actionType: formData.actionType,
      teamId: formData.teamId || undefined,
    };

    if (formData.hasCondition && formData.conditionField) {
      dto.conditions = {
        field: formData.conditionField,
        operator: formData.conditionOperator,
        value: formData.conditionValue,
      };
    }

    const result = await createApprovalRule(dto);
    if (result.success && result.data) {
      setRules([result.data, ...rules]);
      setIsCreateModalOpen(false);
      resetForm();
    }
    setIsLoading(false);
  };

  const handleUpdateRule = async () => {
    if (!editingRule || !formData.name.trim()) return;
    setIsLoading(true);

    const dto: any = {
      name: formData.name,
    };

    if (formData.hasCondition && formData.conditionField) {
      dto.conditions = {
        field: formData.conditionField,
        operator: formData.conditionOperator,
        value: formData.conditionValue,
      };
    } else {
      dto.conditions = null;
    }

    const result = await updateApprovalRule(editingRule.id, dto);
    if (result.success && result.data) {
      setRules(rules.map((r) => (r.id === result.data!.id ? result.data! : r)));
      setIsEditModalOpen(false);
      setEditingRule(null);
      resetForm();
    }
    setIsLoading(false);
  };

  const handleDeleteRule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this rule?')) return;
    setIsLoading(true);
    const result = await deleteApprovalRule(id);
    if (result.success) {
      setRules(rules.filter((r) => r.id !== id));
    }
    setIsLoading(false);
    setOpenDropdown(null);
  };

  const handleToggleRule = async (rule: ApprovalRule) => {
    setIsLoading(true);
    const result = await toggleApprovalRule(rule.id, !rule.isEnabled);
    if (result.success && result.data) {
      setRules(rules.map((r) => (r.id === result.data!.id ? result.data! : r)));
    }
    setIsLoading(false);
    setOpenDropdown(null);
  };

  const openEditModal = (rule: ApprovalRule) => {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      entityType: rule.entityType,
      actionType: rule.actionType,
      teamId: rule.teamId || '',
      hasCondition: !!rule.conditions?.field,
      conditionField: rule.conditions?.field || '',
      conditionOperator: rule.conditions?.operator || 'gt',
      conditionValue: rule.conditions?.value?.toString() || '',
    });
    setIsEditModalOpen(true);
    setOpenDropdown(null);
  };

  const formatCondition = (conditions: ApprovalRule['conditions']) => {
    if (!conditions?.field) return 'All actions';
    const operator = OPERATORS.find((o) => o.value === conditions.operator);
    return `${conditions.field} ${operator?.label.toLowerCase() || conditions.operator} ${conditions.value}`;
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/settings/automation/playbooks"
                className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                  Approval Rules
                </h1>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                  Configure when team members need manager approval for actions
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              New Rule
            </button>
          </div>
        </div>
      </div>

      {/* Rules List */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        {rules.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
              <Shield className="w-8 h-8 text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              No Approval Rules Yet
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400 mb-6">
              Create your first approval rule to require manager approval for certain actions
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create Rule
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-100 dark:border-zinc-800">
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Rule
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Entity
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Action
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Condition
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Scope
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {rules.map((rule) => (
                  <tr
                    key={rule.id}
                    className={`hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${
                      !rule.isEnabled ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
                          <Shield className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                        </div>
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {rule.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-600 dark:text-zinc-400">
                      {ENTITY_TYPES.find((e) => e.value === rule.entityType)?.label}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                          rule.actionType === 'DELETE'
                            ? 'bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400'
                            : rule.actionType === 'UPDATE'
                              ? 'bg-yellow-100 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400'
                              : 'bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400'
                        }`}
                      >
                        {rule.actionType}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-600 dark:text-zinc-400">
                      {formatCondition(rule.conditions)}
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-600 dark:text-zinc-400">
                      {rule.team?.name || 'Organization-wide'}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => handleToggleRule(rule)}
                        className="flex items-center gap-1"
                        disabled={isLoading}
                      >
                        {rule.isEnabled ? (
                          <ToggleRight className="w-6 h-6 text-green-500" />
                        ) : (
                          <ToggleLeft className="w-6 h-6 text-zinc-400" />
                        )}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <div className="relative">
                        <button
                          onClick={() =>
                            setOpenDropdown(openDropdown === rule.id ? null : rule.id)
                          }
                          className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded"
                        >
                          <MoreHorizontal className="w-4 h-4 text-zinc-400" />
                        </button>
                        {openDropdown === rule.id && (
                          <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg z-10">
                            <button
                              onClick={() => openEditModal(rule)}
                              className="w-full px-4 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                            >
                              <Edit className="w-4 h-4" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteRule(rule.id)}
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
          title="Create Approval Rule"
          onClose={() => {
            setIsCreateModalOpen(false);
            resetForm();
          }}
        >
          <RuleForm
            formData={formData}
            setFormData={setFormData}
            teams={teams}
            isEdit={false}
            isLoading={isLoading}
            onSubmit={handleCreateRule}
            onCancel={() => {
              setIsCreateModalOpen(false);
              resetForm();
            }}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && editingRule && (
        <Modal
          title="Edit Approval Rule"
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingRule(null);
            resetForm();
          }}
        >
          <RuleForm
            formData={formData}
            setFormData={setFormData}
            teams={teams}
            isEdit={true}
            isLoading={isLoading}
            onSubmit={handleUpdateRule}
            onCancel={() => {
              setIsEditModalOpen(false);
              setEditingRule(null);
              resetForm();
            }}
          />
        </Modal>
      )}
    </div>
  );
}

// Form Component
function RuleForm({
  formData,
  setFormData,
  teams,
  isEdit,
  isLoading,
  onSubmit,
  onCancel,
}: {
  formData: {
    name: string;
    entityType: ApprovalEntity;
    actionType: ApprovalAction;
    teamId: string;
    hasCondition: boolean;
    conditionField: string;
    conditionOperator: string;
    conditionValue: string;
  };
  setFormData: (data: typeof formData) => void;
  teams: Team[];
  isEdit: boolean;
  isLoading: boolean;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const availableFields = COMMON_FIELDS[formData.entityType] || [];

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Rule Name
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
          placeholder="e.g., Approve high-value deals"
        />
      </div>

      {!isEdit && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Entity Type
              </label>
              <select
                value={formData.entityType}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    entityType: e.target.value as ApprovalEntity,
                    conditionField: '',
                  })
                }
                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
              >
                {ENTITY_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Action Type
              </label>
              <select
                value={formData.actionType}
                onChange={(e) =>
                  setFormData({ ...formData, actionType: e.target.value as ApprovalAction })
                }
                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
              >
                {ACTION_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Team Scope (optional)
            </label>
            <select
              value={formData.teamId}
              onChange={(e) => setFormData({ ...formData, teamId: e.target.value })}
              className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
            >
              <option value="">Organization-wide</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      <div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.hasCondition}
            onChange={(e) =>
              setFormData({ ...formData, hasCondition: e.target.checked })
            }
            className="w-4 h-4 text-orange-500 rounded border-zinc-300"
          />
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Add condition (only require approval when condition is met)
          </span>
        </label>
      </div>

      {formData.hasCondition && (
        <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg space-y-3">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Field
            </label>
            <select
              value={formData.conditionField}
              onChange={(e) =>
                setFormData({ ...formData, conditionField: e.target.value })
              }
              className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
            >
              <option value="">Select field...</option>
              {availableFields.map((field) => (
                <option key={field.value} value={field.value}>
                  {field.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Operator
              </label>
              <select
                value={formData.conditionOperator}
                onChange={(e) =>
                  setFormData({ ...formData, conditionOperator: e.target.value })
                }
                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
              >
                {OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Value
              </label>
              <input
                type="text"
                value={formData.conditionValue}
                onChange={(e) =>
                  setFormData({ ...formData, conditionValue: e.target.value })
                }
                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                placeholder="e.g., 10000"
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
        >
          Cancel
        </button>
        <button
          onClick={onSubmit}
          disabled={isLoading || !formData.name.trim()}
          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
        >
          {isLoading ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Rule'}
        </button>
      </div>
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
