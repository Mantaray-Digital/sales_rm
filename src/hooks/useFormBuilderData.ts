'use client';

import { useMemo } from 'react';
import type { Id } from '@/convex/_generated/dataModel';
import type { Form, FormField } from '@/components/sections/forms/types';
import {
  useForm,
  useUpdateForm,
  useCreateFormField,
  useUpdateFormField,
  useDeleteFormField,
  useReorderFormFields,
} from '@/hooks/convex/useForms';

export function useFormBuilderData(formId: string) {
  const formData = useForm(formId ? formId as Id<"forms"> : null);
  
  const { updateForm: updateFormMutation, isLoading: updateFormLoading, error: updateFormError } = useUpdateForm();
  const { createField: createFieldMutation, isLoading: createFieldLoading, error: createFieldError } = useCreateFormField();
  const { updateField: updateFieldMutation, isLoading: updateFieldLoading, error: updateFieldError } = useUpdateFormField();
  const { deleteField: deleteFieldMutation, isLoading: deleteFieldLoading } = useDeleteFormField();
  const { reorderFields: reorderFieldsMutation, isLoading: reorderFieldsLoading } = useReorderFormFields();

  const form = useMemo<Form | null>(() => {
    if (!formData) return null;
    return {
      id: String(formData._id),
      name: formData.name,
      description: formData.description ?? null,
      slug: formData.slug,
      isActive: formData.isActive,
      isPublic: formData.isPublic,
      stageId: formData.stageId ? String(formData.stageId) : null,
      listId: formData.listId ? String(formData.listId) : null,
      list: formData.list ? {
        id: String(formData.list._id),
        name: formData.list.name,
        color: formData.list.color,
      } : undefined,
      stage: formData.stage ? {
        id: String(formData.stage._id),
        name: formData.stage.name,
        color: formData.stage.color,
      } : undefined,
      defaultOwnerId: formData.defaultOwnerId ? String(formData.defaultOwnerId) : null,
      defaultTeamId: formData.defaultTeamId ? String(formData.defaultTeamId) : null,
      defaultOwner: formData.defaultOwner ? {
        id: String(formData.defaultOwner._id),
        name: formData.defaultOwner.name,
      } : undefined,
      defaultTeam: formData.defaultTeam ? {
        id: String(formData.defaultTeam._id),
        name: formData.defaultTeam.name,
      } : undefined,
      submitButtonText: formData.submitButtonText ?? 'Submit',
      successMessage: formData.successMessage ?? null,
      successRedirectUrl: formData.successRedirectUrl ?? null,
      primaryColor: formData.primaryColor ?? '#f97316',
      backgroundColor: formData.backgroundColor ?? '#ffffff',
      logoUrl: formData.logoUrl ?? null,
      landingPageEnabled: formData.landingPageEnabled ?? false,
      landingPageTitle: formData.landingPageTitle ?? null,
      landingPageSubtitle: formData.landingPageSubtitle ?? null,
      landingPageContent: formData.landingPageContent ?? null,
      embedEnabled: formData.embedEnabled ?? false,
      embedAllowedDomains: formData.embedAllowedDomains ?? [],
      trackingEnabled: formData.trackingEnabled ?? false,
      facebookPixelId: formData.facebookPixelId ?? null,
      googleAnalyticsId: formData.googleAnalyticsId ?? null,
      googleTagManagerId: formData.googleTagManagerId ?? null,
      customTrackingCode: formData.customTrackingCode ?? null,
      createdAt: new Date(formData.createdAt).toISOString(),
      updatedAt: new Date(formData.updatedAt).toISOString(),
      viewCount: formData.viewCount,
      submissionCount: formData.submissionCount,
      fields: (formData.fields ?? []).map((f) => ({
        id: String(f._id),
        formId: String(f.formId),
        key: f.key,
        label: f.label,
        type: f.type,
        placeholder: f.placeholder ?? null,
        helpText: f.helpText ?? null,
        defaultValue: f.defaultValue ?? null,
        isRequired: f.isRequired,
        options: f.options ?? null,
        minLength: f.minLength ?? null,
        maxLength: f.maxLength ?? null,
        minValue: f.minValue ?? null,
        maxValue: f.maxValue ?? null,
        pattern: f.pattern ?? null,
        order: f.order,
        width: f.width,
        isHidden: f.isHidden,
        conditions: f.conditions ?? null,
        createdAt: new Date(f.createdAt).toISOString(),
        updatedAt: new Date(f.updatedAt).toISOString(),
      })),
    };
  }, [formData]);

  const fields = useMemo<FormField[]>(() => {
    return form?.fields ?? [];
  }, [form]);

  const loading = formData === undefined;
  const error = updateFormError || createFieldError || updateFieldError;

  const fetchForm = async () => {
    return form;
  };

  const saveForm = async (formUpdateData: Partial<Form>) => {
    try {
      await updateFormMutation(formId as Id<"forms">, {
        name: formUpdateData.name,
        description: formUpdateData.description ?? undefined,
        stageId: formUpdateData.stageId ? formUpdateData.stageId as Id<"leadStages"> : undefined,
        listId: formUpdateData.listId ? formUpdateData.listId as Id<"leadLists"> : undefined,
        isActive: formUpdateData.isActive,
        isPublic: formUpdateData.isPublic,
        submitButtonText: formUpdateData.submitButtonText,
        successMessage: formUpdateData.successMessage ?? undefined,
        successRedirectUrl: formUpdateData.successRedirectUrl ?? undefined,
        defaultOwnerId: formUpdateData.defaultOwnerId ? formUpdateData.defaultOwnerId as Id<"users"> : undefined,
        defaultTeamId: formUpdateData.defaultTeamId ? formUpdateData.defaultTeamId as Id<"teams"> : undefined,
        primaryColor: formUpdateData.primaryColor,
        backgroundColor: formUpdateData.backgroundColor,
        logoUrl: formUpdateData.logoUrl ?? undefined,
        landingPageEnabled: formUpdateData.landingPageEnabled,
        landingPageTitle: formUpdateData.landingPageTitle ?? undefined,
        landingPageSubtitle: formUpdateData.landingPageSubtitle ?? undefined,
        landingPageContent: formUpdateData.landingPageContent ?? undefined,
        embedEnabled: formUpdateData.embedEnabled,
        embedAllowedDomains: formUpdateData.embedAllowedDomains,
        trackingEnabled: formUpdateData.trackingEnabled,
        facebookPixelId: formUpdateData.facebookPixelId ?? undefined,
        googleAnalyticsId: formUpdateData.googleAnalyticsId ?? undefined,
        googleTagManagerId: formUpdateData.googleTagManagerId ?? undefined,
        customTrackingCode: formUpdateData.customTrackingCode ?? undefined,
      });
      return form;
    } catch (e) {
      throw e instanceof Error ? e : new Error('Failed to save form');
    }
  };

  const addField = async (field: Partial<FormField>) => {
    try {
      if (!field.key || !field.label || !field.type) {
        throw new Error('Key, label, and type are required');
      }
      const newFieldId = await createFieldMutation({
        formId: formId as Id<"forms">,
        key: field.key,
        label: field.label,
        type: field.type,
        placeholder: field.placeholder ?? undefined,
        helpText: field.helpText ?? undefined,
        defaultValue: field.defaultValue ?? undefined,
        options: field.options ?? undefined,
        isRequired: field.isRequired,
        minLength: field.minLength ?? undefined,
        maxLength: field.maxLength ?? undefined,
        minValue: field.minValue ?? undefined,
        maxValue: field.maxValue ?? undefined,
        pattern: field.pattern ?? undefined,
        order: field.order,
        width: field.width,
        isHidden: field.isHidden,
        conditions: field.conditions ?? undefined,
      });
      return {
        ...field,
        id: String(newFieldId),
        formId,
      } as FormField;
    } catch (e) {
      throw e instanceof Error ? e : new Error('Failed to add field');
    }
  };

  const updateField = async (fieldId: string, updates: Partial<FormField>) => {
    try {
      await updateFieldMutation(
        formId as Id<"forms">,
        fieldId as Id<"formFields">,
        {
          key: updates.key,
          label: updates.label,
          type: updates.type,
          placeholder: updates.placeholder ?? undefined,
          helpText: updates.helpText ?? undefined,
          defaultValue: updates.defaultValue ?? undefined,
          options: updates.options ?? undefined,
          isRequired: updates.isRequired,
          minLength: updates.minLength ?? undefined,
          maxLength: updates.maxLength ?? undefined,
          minValue: updates.minValue ?? undefined,
          maxValue: updates.maxValue ?? undefined,
          pattern: updates.pattern ?? undefined,
          order: updates.order,
          width: updates.width,
          isHidden: updates.isHidden,
          conditions: updates.conditions ?? undefined,
        }
      );
      return {
        ...fields.find(f => f.id === fieldId),
        ...updates,
      } as FormField;
    } catch (e) {
      throw e instanceof Error ? e : new Error('Failed to update field');
    }
  };

  const deleteField = async (fieldId: string) => {
    try {
      await deleteFieldMutation(formId as Id<"forms">, fieldId as Id<"formFields">);
    } catch (e) {
      throw e instanceof Error ? e : new Error('Failed to delete field');
    }
  };

  const reorderFields = async (fieldOrder: { id: string; order: number }[]) => {
    try {
      await reorderFieldsMutation(
        formId as Id<"forms">,
        fieldOrder.map(f => ({ id: f.id as Id<"formFields">, order: f.order }))
      );
    } catch (e) {
      throw e instanceof Error ? e : new Error('Failed to reorder fields');
    }
  };

  return {
    form,
    fields,
    loading: loading || updateFormLoading || createFieldLoading || updateFieldLoading || deleteFieldLoading || reorderFieldsLoading,
    error,
    fetchForm,
    saveForm,
    addField,
    updateField,
    deleteField,
    reorderFields,
  };
}
