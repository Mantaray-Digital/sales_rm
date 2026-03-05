"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
import { useCallback, useState } from "react";

type FormFieldType =
  | "TEXT"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "TEXTAREA"
  | "SELECT"
  | "MULTI_SELECT"
  | "CHECKBOX"
  | "RADIO"
  | "DATE"
  | "DATETIME"
  | "FILE"
  | "HIDDEN"
  | "CURRENCY"
  | "URL"
  | "RATING";

type FormListParams = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
};

export function useForms(params?: FormListParams) {
  const sessionId = useSessionId();
  return useQuery(
    api.forms.queries.list,
    sessionId ? { sessionId, ...params } : "skip"
  );
}

export function useForm(id: Id<"forms"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.forms.queries.getById,
    sessionId && id ? { sessionId, id } : "skip"
  );
}

export function usePublicForm(slug: string | null) {
  return useQuery(
    api.forms.queries.getBySlug,
    slug ? { slug } : "skip"
  );
}

export function useFormSubmissions(formId: Id<"forms"> | null, params?: { page?: number; limit?: number }) {
  const sessionId = useSessionId();
  return useQuery(
    api.forms.queries.submissions,
    sessionId && formId ? { sessionId, formId, ...params } : "skip"
  );
}

export function useFormAnalytics(formId: Id<"forms"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.forms.queries.analytics,
    sessionId && formId ? { sessionId, formId } : "skip"
  );
}

export function useFormFields(formId: Id<"forms"> | null) {
  const sessionId = useSessionId();
  return useQuery(
    api.forms.queries.fields,
    sessionId && formId ? { sessionId, formId } : "skip"
  );
}

type CreateFormData = {
  name: string;
  description?: string;
  stageId?: Id<"leadStages">;
  listId?: Id<"leadLists">;
  isActive?: boolean;
  isPublic?: boolean;
  submitButtonText?: string;
  successMessage?: string;
  successRedirectUrl?: string;
  defaultOwnerId?: Id<"users">;
  defaultTeamId?: Id<"teams">;
  primaryColor?: string;
  backgroundColor?: string;
  logoUrl?: string;
  landingPageEnabled?: boolean;
  landingPageTitle?: string;
  landingPageSubtitle?: string;
  landingPageContent?: string;
  embedEnabled?: boolean;
  embedAllowedDomains?: string[];
  trackingEnabled?: boolean;
  facebookPixelId?: string;
  googleAnalyticsId?: string;
  googleTagManagerId?: string;
  customTrackingCode?: string;
};

export function useCreateForm() {
  const createMutation = useMutation(api.forms.mutations.create);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createForm = useCallback(
    async (data: CreateFormData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ sessionId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create form";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, sessionId]
  );

  return { createForm, isLoading, error };
}

type UpdateFormData = Partial<Omit<CreateFormData, "stageId" | "listId">> & {
  stageId?: Id<"leadStages">;
  listId?: Id<"leadLists">;
};

export function useUpdateForm() {
  const updateMutation = useMutation(api.forms.mutations.update);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateForm = useCallback(
    async (id: Id<"forms">, data: UpdateFormData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ sessionId, id, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update form";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, sessionId]
  );

  return { updateForm, isLoading, error };
}

export function useDeleteForm() {
  const deleteMutation = useMutation(api.forms.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteForm = useCallback(
    async (id: Id<"forms">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await deleteMutation({ sessionId, id });
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, sessionId]
  );

  return { deleteForm, isLoading };
}

export function useDuplicateForm() {
  const duplicateMutation = useMutation(api.forms.mutations.duplicate);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const duplicateForm = useCallback(
    async (id: Id<"forms">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await duplicateMutation({ sessionId, id });
      } finally {
        setIsLoading(false);
      }
    },
    [duplicateMutation, sessionId]
  );

  return { duplicateForm, isLoading };
}

type CreateFieldData = {
  formId: Id<"forms">;
  key: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  helpText?: string;
  defaultValue?: string;
  options?: unknown;
  isRequired?: boolean;
  minLength?: number;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
  pattern?: string;
  order?: number;
  width?: number;
  isHidden?: boolean;
  conditions?: unknown;
};

export function useCreateFormField() {
  const createMutation = useMutation(api.forms.mutations.createField);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createField = useCallback(
    async (data: CreateFieldData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ sessionId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create field";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, sessionId]
  );

  return { createField, isLoading, error };
}

type UpdateFieldData = Partial<Omit<CreateFieldData, "formId" | "key">> & {
  key?: string;
};

export function useUpdateFormField() {
  const updateMutation = useMutation(api.forms.mutations.updateField);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateField = useCallback(
    async (formId: Id<"forms">, fieldId: Id<"formFields">, data: UpdateFieldData) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ sessionId, formId, fieldId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update field";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, sessionId]
  );

  return { updateField, isLoading, error };
}

export function useDeleteFormField() {
  const deleteMutation = useMutation(api.forms.mutations.removeField);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteField = useCallback(
    async (formId: Id<"forms">, fieldId: Id<"formFields">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await deleteMutation({ sessionId, formId, fieldId });
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, sessionId]
  );

  return { deleteField, isLoading };
}

export function useReorderFormFields() {
  const reorderMutation = useMutation(api.forms.mutations.reorderFields);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const reorderFields = useCallback(
    async (formId: Id<"forms">, fields: { id: Id<"formFields">; order: number }[]) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await reorderMutation({ sessionId, formId, fields });
      } finally {
        setIsLoading(false);
      }
    },
    [reorderMutation, sessionId]
  );

  return { reorderFields, isLoading };
}

type SubmitFormData = {
  slug: string;
  data: Record<string, unknown>;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  ipAddress?: string;
  userAgent?: string;
  referrer?: string;
  deviceType?: string;
};

export function useSubmitPublicForm() {
  const submitMutation = useMutation(api.forms.mutations.submitPublic);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitForm = useCallback(
    async (data: SubmitFormData) => {
      setIsLoading(true);
      setError(null);
      try {
        return await submitMutation(data);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to submit form";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [submitMutation]
  );

  return { submitForm, isLoading, error };
}

export function useIncrementFormViewCount() {
  const incrementMutation = useMutation(api.forms.mutations.incrementViewCount);
  const [isLoading, setIsLoading] = useState(false);

  const incrementViewCount = useCallback(
    async (slug: string) => {
      setIsLoading(true);
      try {
        return await incrementMutation({ slug });
      } finally {
        setIsLoading(false);
      }
    },
    [incrementMutation]
  );

  return { incrementViewCount, isLoading };
}
