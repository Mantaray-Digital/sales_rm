"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

// `api.forms.*` resolution through Convex's FilterApi triggers TS2589 against
// our 60-table schema. Use direct function references with explicit shapes,
// mirroring the workaround in useAuth.ts.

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

export interface FormFieldDoc {
  _id: Id<"formFields">;
  _creationTime: number;
  formId: Id<"forms">;
  key: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  helpText?: string;
  defaultValue?: string;
  options?: unknown;
  isRequired: boolean;
  minLength?: number;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
  pattern?: string;
  order: number;
  width: number;
  isHidden: boolean;
  conditions?: unknown;
  createdAt: number;
  updatedAt: number;
}

export interface FormDoc {
  _id: Id<"forms">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  name: string;
  slug: string;
  description?: string;
  stageId?: Id<"leadStages">;
  listId?: Id<"leadLists">;
  isActive: boolean;
  isPublic: boolean;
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
  viewCount: number;
  submissionCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface FormListItem extends FormDoc {
  stage: { _id: Id<"leadStages">; name: string; color: string } | null;
  list: { _id: Id<"leadLists">; name: string; color: string } | null;
  defaultOwner: { _id: Id<"users">; name: string } | null;
  _count: { fields: number; submissions: number; leads: number };
}

interface FormListResult {
  data: FormListItem[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface FormDetail extends FormDoc {
  stage: { _id: Id<"leadStages">; name: string; color: string } | null;
  list: { _id: Id<"leadLists">; name: string; color: string } | null;
  defaultOwner: { _id: Id<"users">; name: string } | null;
  defaultTeam: { _id: Id<"teams">; name: string } | null;
  fields: FormFieldDoc[];
  _count: { submissions: number; leads: number };
}

export type PublicFormFieldDoc = FormFieldDoc;

export interface PublicForm {
  _id: Id<"forms">;
  name: string;
  description?: string;
  submitButtonText?: string;
  successMessage?: string;
  successRedirectUrl?: string;
  primaryColor?: string;
  backgroundColor?: string;
  logoUrl?: string;
  landingPageEnabled?: boolean;
  landingPageTitle?: string;
  landingPageSubtitle?: string;
  landingPageContent?: string;
  trackingEnabled?: boolean;
  facebookPixelId?: string;
  googleAnalyticsId?: string;
  googleTagManagerId?: string;
  customTrackingCode?: string;
  fields: PublicFormFieldDoc[];
  organization: { name: string; logoUrl?: string } | null;
}

export interface FormSubmissionDoc {
  _id: Id<"formSubmissions">;
  _creationTime: number;
  formId: Id<"forms">;
  data: unknown;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  ipAddress?: string;
  userAgent?: string;
  referrer?: string;
  deviceType?: string;
  leadId?: Id<"leads">;
  submittedAt: number;
}

interface SubmissionListResult {
  data: FormSubmissionDoc[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface FormAnalyticsResult {
  views: number;
  submissions: number;
  leads: number;
  conversionRate: number;
  bySource: Array<{ source: string; count: number }>;
}

interface FieldsListResult {
  data: FormFieldDoc[];
}

type FormListParams = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
} & Record<string, unknown>;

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
} & Record<string, unknown>;

type UpdateFormData = Partial<Omit<CreateFormData, "stageId" | "listId">> & {
  stageId?: Id<"leadStages">;
  listId?: Id<"leadLists">;
};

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
} & Record<string, unknown>;

type UpdateFieldData = Partial<Omit<CreateFieldData, "formId" | "key">> & {
  key?: string;
};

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
} & Record<string, unknown>;

interface SubmitFormResult {
  success: boolean;
  message: string;
  redirectUrl?: string;
  leadId: Id<"leads">;
}

const listRef = makeFunctionReference<"query", FormListParams, FormListResult>(
  "forms/queries:list"
);
const getByIdRef = makeFunctionReference<"query", { id: Id<"forms"> }, FormDetail>(
  "forms/queries:getById"
);
const getBySlugRef = makeFunctionReference<"query", { slug: string }, PublicForm>(
  "forms/queries:getBySlug"
);
const submissionsRef = makeFunctionReference<
  "query",
  { formId: Id<"forms">; page?: number; limit?: number } & Record<string, unknown>,
  SubmissionListResult
>("forms/queries:submissions");
const analyticsRef = makeFunctionReference<
  "query",
  { formId: Id<"forms"> },
  FormAnalyticsResult
>("forms/queries:analytics");
const fieldsRef = makeFunctionReference<
  "query",
  { formId: Id<"forms"> },
  FieldsListResult
>("forms/queries:fields");

const createRef = makeFunctionReference<"mutation", CreateFormData, Id<"forms">>(
  "forms/mutations:create"
);
const updateRef = makeFunctionReference<
  "mutation",
  UpdateFormData & { id: Id<"forms"> },
  Id<"forms">
>("forms/mutations:update");
const removeRef = makeFunctionReference<
  "mutation",
  { id: Id<"forms"> },
  { success: boolean }
>("forms/mutations:remove");
const duplicateRef = makeFunctionReference<
  "mutation",
  { id: Id<"forms"> },
  Id<"forms">
>("forms/mutations:duplicate");

const createFieldRef = makeFunctionReference<
  "mutation",
  CreateFieldData,
  Id<"formFields">
>("forms/mutations:createField");
const updateFieldRef = makeFunctionReference<
  "mutation",
  UpdateFieldData & { formId: Id<"forms">; fieldId: Id<"formFields"> },
  Id<"formFields">
>("forms/mutations:updateField");
const removeFieldRef = makeFunctionReference<
  "mutation",
  { formId: Id<"forms">; fieldId: Id<"formFields"> },
  { success: boolean }
>("forms/mutations:removeField");
const reorderFieldsRef = makeFunctionReference<
  "mutation",
  { formId: Id<"forms">; fields: { id: Id<"formFields">; order: number }[] } & Record<
    string,
    unknown
  >,
  { success: boolean }
>("forms/mutations:reorderFields");

const submitPublicRef = makeFunctionReference<
  "mutation",
  SubmitFormData,
  SubmitFormResult
>("forms/mutations:submitPublic");
const incrementViewCountRef = makeFunctionReference<
  "mutation",
  { slug: string },
  { success: boolean }
>("forms/mutations:incrementViewCount");

export function useForms(params?: FormListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? { ...params } : "skip");
}

export function useForm(id: Id<"forms"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function usePublicForm(slug: string | null) {
  return useQuery(getBySlugRef, slug ? { slug } : "skip");
}

export function useFormSubmissions(
  formId: Id<"forms"> | null,
  params?: { page?: number; limit?: number }
) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    submissionsRef,
    isAuthenticated && formId ? { formId, ...params } : "skip"
  );
}

export function useFormAnalytics(formId: Id<"forms"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(analyticsRef, isAuthenticated && formId ? { formId } : "skip");
}

export function useFormFields(formId: Id<"forms"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(fieldsRef, isAuthenticated && formId ? { formId } : "skip");
}

export function useCreateForm() {
  const createMutation = useMutation(createRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createForm = useCallback(
    async (data: CreateFormData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create form";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createForm, isLoading, error };
}

export function useUpdateForm() {
  const updateMutation = useMutation(updateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateForm = useCallback(
    async (id: Id<"forms">, data: UpdateFormData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ id, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update form";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateForm, isLoading, error };
}

export function useDeleteForm() {
  const deleteMutation = useMutation(removeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteForm = useCallback(
    async (id: Id<"forms">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await deleteMutation({ id });
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteForm, isLoading };
}

export function useDuplicateForm() {
  const duplicateMutation = useMutation(duplicateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const duplicateForm = useCallback(
    async (id: Id<"forms">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await duplicateMutation({ id });
      } finally {
        setIsLoading(false);
      }
    },
    [duplicateMutation, isAuthenticated]
  );

  return { duplicateForm, isLoading };
}

export function useCreateFormField() {
  const createMutation = useMutation(createFieldRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createField = useCallback(
    async (data: CreateFieldData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await createMutation({ ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create field";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createField, isLoading, error };
}

export function useUpdateFormField() {
  const updateMutation = useMutation(updateFieldRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateField = useCallback(
    async (formId: Id<"forms">, fieldId: Id<"formFields">, data: UpdateFieldData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        return await updateMutation({ formId, fieldId, ...data });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to update field";
        setError(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateField, isLoading, error };
}

export function useDeleteFormField() {
  const deleteMutation = useMutation(removeFieldRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteField = useCallback(
    async (formId: Id<"forms">, fieldId: Id<"formFields">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await deleteMutation({ formId, fieldId });
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteField, isLoading };
}

export function useReorderFormFields() {
  const reorderMutation = useMutation(reorderFieldsRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const reorderFields = useCallback(
    async (formId: Id<"forms">, fields: { id: Id<"formFields">; order: number }[]) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await reorderMutation({ formId, fields });
      } finally {
        setIsLoading(false);
      }
    },
    [reorderMutation, isAuthenticated]
  );

  return { reorderFields, isLoading };
}

export function useSubmitPublicForm() {
  const submitMutation = useMutation(submitPublicRef);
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
  const incrementMutation = useMutation(incrementViewCountRef);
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
