'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { FormsList } from '@/components/sections/forms/Forms-list';
import type { Form } from '@/components/sections/forms/types';
import { useForms, useCreateForm, useDeleteForm, useDuplicateForm } from '@/hooks/convex/useForms';
import { useLeadStages } from '@/hooks/convex/useLeads';

export default function FormsPage() {
  const router = useRouter();
  const formsData = useForms();
  const leadStages = useLeadStages();
  const { createForm, isLoading: createLoading, error: createError } = useCreateForm();
  const { deleteForm, isLoading: deleteLoading } = useDeleteForm();
  const { duplicateForm, isLoading: duplicateLoading } = useDuplicateForm();

  const forms = useMemo<Form[]>(() => {
    if (!formsData?.data) return [];
    return formsData.data.map((form) => ({
      id: String(form._id),
      name: form.name,
      description: form.description ?? null,
      slug: form.slug,
      isActive: form.isActive,
      isPublic: form.isPublic,
      stageId: form.stageId ? String(form.stageId) : null,
      stage: form.stage ? {
        id: String(form.stage._id),
        name: form.stage.name,
        color: form.stage.color,
      } : undefined,
      listId: form.listId ? String(form.listId) : null,
      list: form.list ? {
        id: String(form.list._id),
        name: form.list.name,
        color: form.list.color,
      } : undefined,
      defaultOwnerId: form.defaultOwnerId ? String(form.defaultOwnerId) : null,
      defaultTeamId: form.defaultTeamId ? String(form.defaultTeamId) : null,
      defaultOwner: form.defaultOwner ? {
        id: String(form.defaultOwner._id),
        name: form.defaultOwner.name,
      } : undefined,
      submitButtonText: form.submitButtonText ?? 'Submit',
      successMessage: form.successMessage ?? null,
      successRedirectUrl: form.successRedirectUrl ?? null,
      primaryColor: form.primaryColor ?? '#f97316',
      backgroundColor: form.backgroundColor ?? '#ffffff',
      logoUrl: form.logoUrl ?? null,
      landingPageEnabled: form.landingPageEnabled ?? false,
      landingPageTitle: form.landingPageTitle ?? null,
      landingPageSubtitle: form.landingPageSubtitle ?? null,
      landingPageContent: form.landingPageContent ?? null,
      embedEnabled: form.embedEnabled ?? false,
      embedAllowedDomains: form.embedAllowedDomains ?? [],
      trackingEnabled: form.trackingEnabled ?? false,
      facebookPixelId: form.facebookPixelId ?? null,
      googleAnalyticsId: form.googleAnalyticsId ?? null,
      googleTagManagerId: form.googleTagManagerId ?? null,
      customTrackingCode: form.customTrackingCode ?? null,
      createdAt: new Date(form.createdAt).toISOString(),
      updatedAt: new Date(form.updatedAt).toISOString(),
      viewCount: form.viewCount,
      submissionCount: form.submissionCount,
      fields: [],
    }));
  }, [formsData]);

  const loading = formsData === undefined || leadStages === undefined;
  const error = createError;

  const handleCreateForm = async () => {
    try {
      if (!leadStages || leadStages.length === 0) {
        alert('Please create at least one lead stage first');
        return;
      }

      const newFormId = await createForm({
        name: 'New Form',
        stageId: leadStages[0]._id,
      });

      router.push(`/forms/${newFormId}/edit`);
    } catch (err) {
      console.error('Error creating form:', err);
    }
  };

  const handleEditForm = (id: string) => {
    router.push(`/forms/${id}/edit`);
  };

  const handleDeleteForm = async (id: string) => {
    if (!confirm('Are you sure you want to delete this form?')) return;
    
    try {
      await deleteForm(id as import('@/convex/_generated/dataModel').Id<"forms">);
    } catch (err) {
      console.error('Error deleting form:', err);
    }
  };

  const handleDuplicateForm = async (id: string) => {
    try {
      await duplicateForm(id as import('@/convex/_generated/dataModel').Id<"forms">);
    } catch (err) {
      console.error('Error duplicating form:', err);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <FormsList
        forms={forms}
        loading={loading || createLoading || deleteLoading || duplicateLoading}
        error={error}
        onCreateForm={handleCreateForm}
        onEditForm={handleEditForm}
        onDeleteForm={handleDeleteForm}
        onDuplicateForm={handleDuplicateForm}
      />
    </div>
  );
}
