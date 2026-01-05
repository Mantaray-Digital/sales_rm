'use client';

import { useState } from 'react';
import { X, DollarSign, Loader2, Tag as TagIcon, Check } from 'lucide-react';

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

const TEMPERATURES = [
  { value: 'COLD', label: 'Cold' },
  { value: 'WARM', label: 'Warm' },
  { value: 'HOT', label: 'Hot' },
];

interface CreateDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: any) => Promise<{ success: boolean; error?: string }>;
  stages: Array<{ id: string; name: string; probability: number }>;
  contacts: Array<{ id: string; name: string; email: string }>;
  accounts: Array<{ id: string; name: string }>;
  tags?: Array<{ id: string; name: string; color: string }>;
}

export function CreateDealModal({
  isOpen,
  onClose,
  onCreate,
  stages,
  contacts,
  accounts,
  tags = [],
}: CreateDealModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    value: '',
    stageId: stages[0]?.id || '',
    contactId: '',
    accountId: '',
    expectedCloseDate: '',
    priority: 'MEDIUM',
    temperature: 'WARM',
    description: '',
  });

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId]
    );
  };

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = 'Deal name is required';
    }

    if (!formData.value || parseFloat(formData.value) <= 0) {
      errors.value = 'Please enter a valid deal value';
    }

    if (!formData.stageId) {
      errors.stageId = 'Please select a stage';
    }

    if (!formData.contactId) {
      errors.contactId = 'Please select a contact';
    }

    if (!formData.accountId) {
      errors.accountId = 'Please select an account';
    }

    if (!formData.expectedCloseDate) {
      errors.expectedCloseDate = 'Expected close date is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const submitData = {
        name: formData.name,
        value: parseFloat(formData.value),
        stageId: formData.stageId,
        contactId: formData.contactId,
        accountId: formData.accountId,
        expectedCloseDate: formData.expectedCloseDate,
        priority: formData.priority,
        temperature: formData.temperature,
        description: formData.description || undefined,
        tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
      };

      const result = await onCreate(submitData);

      if (result.success) {
        handleClose();
      } else {
        setError(result.error || 'Failed to create deal');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      value: '',
      stageId: stages[0]?.id || '',
      contactId: '',
      accountId: '',
      expectedCloseDate: '',
      priority: 'MEDIUM',
      temperature: 'WARM',
      description: '',
    });
    setSelectedTagIds([]);
    setFieldErrors({});
    setError(null);
    onClose();
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  // Auto-select account when contact is selected (if contact has an account)
  const handleContactChange = (contactId: string) => {
    handleInputChange('contactId', contactId);
    // You could add logic here to auto-select the contact's account
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                Create New Deal
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Add a new deal to your pipeline
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Error message */}
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {/* Deal Info Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Deal Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Deal Name */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Deal Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enterprise License Deal"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.name
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.name}</p>
                )}
              </div>

              {/* Value */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Deal Value ($) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.value}
                  onChange={(e) => handleInputChange('value', e.target.value)}
                  placeholder="50000"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.value
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                />
                {fieldErrors.value && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.value}</p>
                )}
              </div>

              {/* Stage */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Pipeline Stage <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.stageId}
                  onChange={(e) => handleInputChange('stageId', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.stageId
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                >
                  <option value="">Select stage</option>
                  {stages.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                      {stage.name} ({stage.probability}%)
                    </option>
                  ))}
                </select>
                {fieldErrors.stageId && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.stageId}</p>
                )}
              </div>

              {/* Expected Close Date */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Expected Close Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.expectedCloseDate}
                  onChange={(e) => handleInputChange('expectedCloseDate', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.expectedCloseDate
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                />
                {fieldErrors.expectedCloseDate && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.expectedCloseDate}</p>
                )}
              </div>
            </div>
          </div>

          {/* Contact & Account Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Contact & Account
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Contact */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Contact <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.contactId}
                  onChange={(e) => handleContactChange(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.contactId
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                >
                  <option value="">Select contact</option>
                  {contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.name} ({contact.email})
                    </option>
                  ))}
                </select>
                {fieldErrors.contactId && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.contactId}</p>
                )}
              </div>

              {/* Account */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Account <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.accountId}
                  onChange={(e) => handleInputChange('accountId', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.accountId
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-zinc-300 dark:border-zinc-700 focus:ring-orange-500'
                  } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2`}
                >
                  <option value="">Select account</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.accountId && (
                  <p className="mt-1 text-xs text-red-500">{fieldErrors.accountId}</p>
                )}
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Additional Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Priority */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => handleInputChange('priority', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Temperature */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Temperature
                </label>
                <select
                  value={formData.temperature}
                  onChange={(e) => handleInputChange('temperature', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {TEMPERATURES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tags */}
              {tags.length > 0 && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    <TagIcon className="w-4 h-4 inline mr-1" />
                    Tags
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => {
                      const isSelected = selectedTagIds.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTag(tag.id)}
                          className={`px-3 py-1.5 text-sm font-medium rounded-full transition-all flex items-center gap-1 ${
                            isSelected
                              ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 ring-2 ring-orange-500'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                          {tag.name}
                        </button>
                      );
                    })}
                  </div>
                  {selectedTagIds.length > 0 && (
                    <p className="mt-2 text-xs text-zinc-500">
                      {selectedTagIds.length} tag{selectedTagIds.length > 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>
              )}

              {/* Description */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={3}
                  placeholder="Add any notes about this deal..."
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 disabled:bg-zinc-400 dark:disabled:bg-zinc-700 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <DollarSign className="w-4 h-4" />
                Create Deal
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
