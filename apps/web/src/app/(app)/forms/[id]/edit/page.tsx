'use client';

import { useState, useEffect } from 'react';
import { FormBuilder } from '@/components/sections/forms/Form-builder';
import { useFormBuilderData } from '@/hooks/useFormBuilderData';
import type { Form, FormField } from '@/components/sections/forms/types';

interface FormEditorPageProps {
  params: {
    id: string;
  };
}

export default function FormEditorPage({ params }: FormEditorPageProps) {
  const {
    form,
    fields,
    loading,
    error,
    fetchForm,
    saveForm,
    addField,
    updateField,
    deleteField,
    reorderFields,
  } = useFormBuilderData(params.id);

  useEffect(() => {
    fetchForm();
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md p-6 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg">
          <h2 className="text-lg font-semibold text-red-700 dark:text-red-300 mb-2">Error loading form</h2>
          <p className="text-red-600 dark:text-red-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <FormBuilder
        form={form || null}
        fields={fields || []}
        onSave={async (formData) => {
          try {
            await saveForm(formData);
            window.location.href = '/forms';
          } catch (err) {
            console.error('Error saving form:', err);
          }
        }}
        onAddField={addField}
        onUpdateField={updateField}
        onDeleteField={deleteField}
        onReorderFields={reorderFields}
        loading={false}
      />
    </div>
  );
}
