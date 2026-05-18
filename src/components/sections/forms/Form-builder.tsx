'use client';

import { useState } from 'react';
import type { Form, FormField, FormFieldType } from './types';
import { FormFieldPreview } from './Form-field-preview';
import {
  Plus,
  Save,
  ArrowLeft,
  Settings,
  Eye,
  Layout,
  FolderOpen,
} from 'lucide-react';

interface LeadList {
  id: string;
  name: string;
  color: string;
}

interface LeadStage {
  id: string;
  name: string;
  color: string;
}

interface FormBuilderProps {
  form: Form | null;
  fields: FormField[];
  leadLists?: LeadList[];
  leadStages?: LeadStage[];
  onSave: (form: Partial<Form>) => Promise<void>;
  onAddField: (field: Omit<FormField, 'id' | 'formId' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
  onDeleteField: (fieldId: string) => void;
  onReorderFields: (fields: { id: string; order: number }[]) => void;
  loading: boolean;
}

const FIELD_TYPES: { type: FormFieldType; label: string; icon: any }[] = [
  { type: 'TEXT', label: 'Short Text', icon: Plus },
  { type: 'TEXTAREA', label: 'Long Text', icon: Plus },
  { type: 'EMAIL', label: 'Email', icon: Plus },
  { type: 'PHONE', label: 'Phone', icon: Plus },
  { type: 'NUMBER', label: 'Number', icon: Plus },
  { type: 'CURRENCY', label: 'Currency', icon: Plus },
  { type: 'DATE', label: 'Date', icon: Plus },
  { type: 'DATETIME', label: 'Date & Time', icon: Plus },
  { type: 'SELECT', label: 'Dropdown', icon: Plus },
  { type: 'MULTI_SELECT', label: 'Multi Select', icon: Plus },
  { type: 'RADIO', label: 'Radio Buttons', icon: Plus },
  { type: 'CHECKBOX', label: 'Checkbox', icon: Plus },
  { type: 'URL', label: 'Website URL', icon: Plus },
  { type: 'FILE', label: 'File Upload', icon: Plus },
  { type: 'RATING', label: 'Rating', icon: Plus },
  { type: 'HIDDEN', label: 'Hidden Field', icon: Plus },
];

export function FormBuilder({
  form,
  fields,
  leadLists = [],
  leadStages = [],
  onSave,
  onAddField,
  onUpdateField,
  onDeleteField,
  onReorderFields,
  loading,
}: FormBuilderProps) {
  const [activeTab, setActiveTab] = useState<'builder' | 'settings' | 'preview'>('builder');
  const [showFieldPicker, setShowFieldPicker] = useState(false);
  const [formData, setFormData] = useState<Partial<Form>>(form || {});

  const handleSave = async () => {
    const result = await onSave(formData);
    return result;
  };

  const handleAddField = (type: FormFieldType) => {
    const typeToKey: Record<string, string> = {
      TEXT: 'name',
      TEXTAREA: 'message',
      EMAIL: 'email',
      PHONE: 'phone',
      NUMBER: 'number',
      CURRENCY: 'amount',
      DATE: 'date',
      DATETIME: 'datetime',
      SELECT: 'select',
      MULTI_SELECT: 'interests',
      RADIO: 'choice',
      CHECKBOX: 'agree',
      URL: 'website',
      FILE: 'attachment',
      RATING: 'rating',
      HIDDEN: 'source',
    };
    const baseKey = typeToKey[type] || 'field';
    const existingKeys = fields.map(f => f.key);
    let key = baseKey;
    let counter = 1;
    while (existingKeys.includes(key)) {
      key = `${baseKey}_${counter}`;
      counter++;
    }
    const typeToLabel: Record<string, string> = {
      TEXT: 'Full Name',
      TEXTAREA: 'Message',
      EMAIL: 'Email',
      PHONE: 'Phone',
      NUMBER: 'Number',
      CURRENCY: 'Amount',
      DATE: 'Date',
      DATETIME: 'Date & Time',
      SELECT: 'Select Option',
      MULTI_SELECT: 'Select Interests',
      RADIO: 'Choose One',
      CHECKBOX: 'I agree',
      URL: 'Website',
      FILE: 'Upload File',
      RATING: 'Rating',
      HIDDEN: 'Source',
    };
    const newField: Omit<FormField, 'id' | 'formId' | 'createdAt' | 'updatedAt'> = {
      key,
      label: typeToLabel[type] || 'New Field',
      type,
      placeholder: null,
      helpText: null,
      defaultValue: null,
      isRequired: false,
      options: ['SELECT', 'MULTI_SELECT', 'RADIO'].includes(type) ? [{ label: 'Option 1', value: '1' }, { label: 'Option 2', value: '2' }] : null,
      minLength: null,
      maxLength: null,
      minValue: null,
      maxValue: null,
      pattern: null,
      order: fields.length,
      width: 100,
      isHidden: false,
      conditions: null,
    };
    onAddField(newField);
    setShowFieldPicker(false);
  };

  if (!form) {
    return null;
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="max-w-[1800px] mx-auto">
        <div className="sticky top-0 z-20 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between p-4 pl-16 lg:pl-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <button
                onClick={() => window.history.back()}
                className="flex items-center gap-2 px-3 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg text-sm font-medium text-zinc-700 dark:text-zinc-300 transition-colors flex-shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back</span>
              </button>
              <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block" />
              <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 truncate min-w-0">
                Edit Form: {form.name}
              </h1>
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                onClick={() => setShowFieldPicker(!showFieldPicker)}
                className="flex items-center gap-2 px-3 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Field
              </button>
              <button
                onClick={handleSave}
                disabled={loading}
                className="flex items-center gap-2 px-3 py-2 bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1 px-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <button
              onClick={() => setActiveTab('builder')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'builder'
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              <Layout className="w-4 h-4" />
              Builder
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'settings'
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'preview'
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              <Eye className="w-4 h-4" />
              Preview
            </button>
          </div>
        </div>

        {showFieldPicker && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-24">
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-xl max-w-2xl w-full mx-4">
              <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Add Field
                </h2>
                <button
                  onClick={() => setShowFieldPicker(false)}
                  className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-500"
                >
                  <span className="sr-only">Close</span>
                  <Plus className="w-4 h-4 rotate-45" />
                </button>
              </div>
              <div className="p-4 grid grid-cols-3 gap-3 max-h-96 overflow-y-auto">
                {FIELD_TYPES.map((fieldType) => (
                  <button
                    key={fieldType.type}
                    onClick={() => handleAddField(fieldType.type)}
                    className="flex items-start gap-3 p-4 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg text-left transition-colors group"
                  >
                    <fieldType.icon className="w-5 h-5 text-zinc-400 group-hover:text-orange-600" />
                    <div className="flex-1">
                      <div className="font-medium text-zinc-900 dark:text-zinc-50 mb-0.5">
                        {fieldType.label}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {fieldType.type}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="p-6">
          {activeTab === 'builder' && (
            <div className="space-y-6">
              {fields.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-lg border-2 border-dashed border-zinc-300 dark:border-zinc-700">
                  <Layout className="w-12 h-12 mx-auto text-zinc-400 mb-4" />
                  <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-2">
                    No fields added yet
                  </h3>
                  <p className="text-zinc-600 dark:text-zinc-400 mb-4">
                    Click &ldquo;Add Field&rdquo; to start building your form
                  </p>
                  <button
                    onClick={() => setShowFieldPicker(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Your First Field
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {fields
                    .sort((a, b) => a.order - b.order)
                    .map((field) => (
                      <FormFieldPreview
                        key={field.id}
                        field={field}
                        onUpdate={onUpdateField}
                        onDelete={onDeleteField}
                      />
                    ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6 space-y-6">
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                Form Settings
              </h2>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Form Name
                  </label>
                  <input
                    type="text"
                    value={formData.name || form.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Submit Button Text
                  </label>
                  <input
                    type="text"
                    value={formData.submitButtonText || form.submitButtonText}
                    onChange={(e) => setFormData({ ...formData, submitButtonText: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description || form.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
                  rows={3}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-50"
                />
              </div>

              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4 flex items-center gap-2">
                  <FolderOpen className="w-5 h-5 text-orange-500" />
                  Lead Destination
                </h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
                  Choose where leads captured by this form should be added.
                </p>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                      Lead List
                    </label>
                    <select
                      value={formData.listId ?? form.listId ?? ''}
                      onChange={(e) => setFormData({ ...formData, listId: e.target.value || null })}
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-50"
                    >
                      <option value="">No specific list (All Leads)</option>
                      {leadLists.map((list) => (
                        <option key={list.id} value={list.id}>
                          {list.name}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      Leads will be added to this list when submitted
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                      Initial Stage
                    </label>
                    <select
                      value={formData.stageId ?? form.stageId ?? ''}
                      onChange={(e) => setFormData({ ...formData, stageId: e.target.value || null })}
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-50"
                    >
                      <option value="">Use list default stage</option>
                      {leadStages.map((stage) => (
                        <option key={stage.id} value={stage.id}>
                          {stage.name}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      The stage where new leads will start
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Primary Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={formData.primaryColor || form.primaryColor}
                      onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                      className="w-12 h-10 rounded cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.primaryColor || form.primaryColor}
                      onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                      className="flex-1 px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Background Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={formData.backgroundColor || form.backgroundColor}
                      onChange={(e) => setFormData({ ...formData, backgroundColor: e.target.value })}
                      className="w-12 h-10 rounded cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.backgroundColor || form.backgroundColor}
                      onChange={(e) => setFormData({ ...formData, backgroundColor: e.target.value })}
                      className="flex-1 px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={formData.isActive !== undefined ? formData.isActive : form.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 text-orange-600 rounded border-zinc-300"
                  />
                  Form is Active
                </label>

                <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={formData.isPublic !== undefined ? formData.isPublic : form.isPublic}
                    onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                    className="w-4 h-4 text-orange-600 rounded border-zinc-300"
                  />
                  Publicly Accessible
                </label>
              </div>
            </div>
          )}

          {activeTab === 'preview' && (
            <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-8">
              <div className="max-w-lg mx-auto" style={{ backgroundColor: form.backgroundColor }}>
                <div className="mb-6 text-center">
                  {form.logoUrl && (
                    <img src={form.logoUrl} alt="Logo" className="max-h-16 mx-auto mb-4" />
                  )}
                  <h2 className="text-2xl font-bold mb-2" style={{ color: form.primaryColor }}>
                    {form.name}
                  </h2>
                  {form.description && (
                    <p className="text-zinc-600 dark:text-zinc-400">{form.description}</p>
                  )}
                </div>

                <form className="space-y-4">
                  {fields
                    .sort((a, b) => a.order - b.order)
                    .filter((f) => !f.isHidden)
                    .map((field) => (
                      <FormFieldPreview key={field.id} field={field} readonly />
                    ))}
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
