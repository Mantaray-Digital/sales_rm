'use client';

import { useState } from 'react';
import type { Form } from './types';
import {
  Search,
  Plus,
  MoreHorizontal,
  FileText,
  Eye,
  Edit,
  Copy,
  Trash2,
  ExternalLink,
  Share2,
} from 'lucide-react';

interface FormsListProps {
  forms: Form[];
  loading: boolean;
  error: string | null;
  onCreateForm: () => void;
  onEditForm: (id: string) => void;
  onDeleteForm: (id: string) => void;
  onDuplicateForm: (id: string) => void;
}

export function FormsList({
  forms,
  loading,
  error,
  onCreateForm,
  onEditForm,
  onDeleteForm,
  onDuplicateForm,
}: FormsListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showActiveOnly, setShowActiveOnly] = useState(false);

  const filteredForms = forms.filter((form) => {
    const matchesSearch = form.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesActive = !showActiveOnly || form.isActive;
    return matchesSearch && matchesActive;
  });

  const getFormUrl = (slug: string) => {
    return `${window.location.origin}/f/${slug}`;
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="max-w-[1800px] mx-auto p-4 sm:p-6 pl-16 lg:pl-6">
        <div className="mb-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between mb-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 mb-2 truncate">
                Forms
              </h1>
              <p className="text-zinc-600 dark:text-zinc-400">
                Create and manage lead capture forms
              </p>
            </div>
            <button
              onClick={onCreateForm}
              className="self-start flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors whitespace-nowrap flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              New Form
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="flex-1 max-w-md relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Search forms..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 text-zinc-900 dark:text-zinc-50 placeholder-zinc-400"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={showActiveOnly}
                onChange={(e) => setShowActiveOnly(e.target.checked)}
                className="w-4 h-4 text-orange-600 rounded border-zinc-300 focus:ring-orange-500"
              />
              Active only
            </label>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600" />
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="w-12 h-12 text-zinc-400 mb-4" />
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-2">
              {searchQuery ? 'No forms found' : 'No forms yet'}
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400 mb-6">
              {searchQuery
                ? 'Try adjusting your search or filters'
                : 'Create your first form to start capturing leads'}
            </p>
            {!searchQuery && (
              <button
                onClick={onCreateForm}
                className="flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Form
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredForms.map((form) => (
              <div
                key={form.id}
                className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-orange-300 dark:hover:border-orange-700 transition-all group"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: form.primaryColor }}>
                      <FileText className="w-5 h-5 text-white" />
                    </div>
                    <div className="relative">
                      <button className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-1 truncate">
                    {form.name}
                  </h3>
                  {form.description && (
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4 line-clamp-2 h-10">
                      {form.description}
                    </p>
                  )}

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-zinc-600 dark:text-zinc-400">Status</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        form.isActive
                          ? 'bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}>
                        {form.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-zinc-600 dark:text-zinc-400">Submissions</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">
                        {form.submissionCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-zinc-600 dark:text-zinc-400">Stage</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">
                        {form.stage?.name || 'Not set'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onEditForm(form.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg text-sm font-medium transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => window.open(getFormUrl(form.slug), '_blank')}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg text-sm font-medium transition-colors"
                      title="View form"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDuplicateForm(form.id)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg text-sm font-medium transition-colors"
                      title="Duplicate form"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteForm(form.id)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 rounded-lg text-sm font-medium transition-colors"
                      title="Delete form"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
