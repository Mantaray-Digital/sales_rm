'use client';

import { use, useEffect, useMemo } from 'react';
import { FormBuilder } from '@/components/sections/forms/Form-builder';
import { useFormBuilderData } from '@/hooks/useFormBuilderData';
import { useLeadLists } from '@/hooks/convex/useLeadLists';
import { useLeadStages } from '@/hooks/convex/useLeads';

interface FormEditorPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function FormEditorPage({ params }: FormEditorPageProps) {
  const { id } = use(params);
  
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
  } = useFormBuilderData(id);

  const leadListsData = useLeadLists();
  const leadStagesData = useLeadStages();

  const leadLists = useMemo(() => {
    if (!leadListsData) return [];
    return leadListsData.map((list) => ({
      id: String(list._id),
      name: list.name,
      color: list.color,
    }));
  }, [leadListsData]);

  const leadStages = useMemo(() => {
    if (!leadStagesData) return [];
    return leadStagesData.map((stage) => ({
      id: String(stage._id),
      name: stage.name,
      color: stage.color,
    }));
  }, [leadStagesData]);

  useEffect(() => {
    fetchForm();
  }, [id]);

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
        leadLists={leadLists}
        leadStages={leadStages}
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
