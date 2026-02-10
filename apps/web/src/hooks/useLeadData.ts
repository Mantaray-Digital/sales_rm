'use client';

import { useMemo } from 'react';
import type { Id } from '@/convex/_generated/dataModel';
import {
  useLeads,
  useLeadStages,
  useCreateLead,
  useUpdateLead,
  useMoveLeadStage,
  useUpdateLeadScore,
  useDeleteLead,
  useConvertLeadToContact,
  useConvertLeadToDeal,
} from '@/hooks/convex/useLeads';
import { useCreateTag, useTags } from '@/hooks/convex/useTags';

interface LeadStage {
  id: string;
  name: string;
  order: number;
  color?: string;
  isDefault?: boolean;
  isConvertible: boolean;
}

type LostReason = 
  | 'NOT_SUITABLE'
  | 'BAD_TIMING'
  | 'COMPETITOR'
  | 'BUDGET'
  | 'NO_RESPONSE'
  | 'NOT_INTERESTED'
  | 'DUPLICATE'
  | 'INVALID_CONTACT'
  | 'OTHER';

interface Lead {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  website: string | null;
  stageId: string;
  listId?: string | null;
  ownerId: string | null;
  leadSourceId: string | null;
  formId: string | null;
  score: number;
  status: 'ACTIVE' | 'CONVERTED' | 'LOST';
  temperature: 'HOT' | 'WARM' | 'COLD';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  notes: string | null;
  customFields: unknown;
  tags: { id: string; name: string; color: string }[];
  owner?: { id: string; name: string; avatarUrl?: string };
  leadSource?: { id: string; name: string };
  form?: { id: string; name: string };
  stage?: LeadStage;
  createdAt: string;
  updatedAt: string;
  convertedAt: string | null;
  convertedToContactId: string | null;
  convertedToDealId: string | null;
  lostReason?: LostReason | null;
  lostReasonOther?: string | null;
  lostAt?: string | null;
  snoozeUntil?: string | null;
  snoozeReason?: string | null;
  daysInStage?: number;
}

interface LeadTag {
  id: string;
  name: string;
  color: string;
}

interface UseLeadDataParams {
  stageId?: string;
  temperature?: 'HOT' | 'WARM' | 'COLD';
  priority?: 'HIGH' | 'MEDIUM' | 'LOW';
  ownerId?: string;
  minScore?: number;
  maxScore?: number;
}

export function useLeadData(params?: UseLeadDataParams) {
  const leadsData = useLeads({
    limit: 10000,
    stageId: params?.stageId ? params.stageId as Id<"leadStages"> : undefined,
    temperature: params?.temperature,
    priority: params?.priority,
    ownerId: params?.ownerId ? params.ownerId as Id<"users"> : undefined,
    minScore: params?.minScore,
    maxScore: params?.maxScore,
  });
  const stagesData = useLeadStages();
  const tagsData = useTags();
  
  const { createLead: createLeadMutation, isLoading: createLoading, error: createError } = useCreateLead();
  const { updateLead: updateLeadMutation, isLoading: updateLoading, error: updateError } = useUpdateLead();
  const { moveLeadStage: moveLeadMutation, isLoading: moveLoading } = useMoveLeadStage();
  const { updateLeadScore: updateScoreMutation, isLoading: scoreLoading } = useUpdateLeadScore();
  const { deleteLead: deleteLeadMutation, isLoading: deleteLoading } = useDeleteLead();
  const { convertToContact: convertContactMutation, isLoading: convertContactLoading, error: convertContactError } = useConvertLeadToContact();
  const { convertToDeal: convertDealMutation, isLoading: convertDealLoading, error: convertDealError } = useConvertLeadToDeal();
  const { createTag: createTagMutation, isLoading: createTagLoading } = useCreateTag();

  const leads = useMemo<Lead[]>(() => {
    if (!leadsData?.data) return [];
    return leadsData.data.map((lead) => ({
      id: String(lead._id),
      firstName: lead.firstName ?? null,
      lastName: lead.lastName ?? null,
      email: lead.email ?? null,
      phone: lead.phone ?? null,
      company: lead.company ?? null,
      jobTitle: lead.jobTitle ?? null,
      website: lead.website ?? null,
      stageId: String(lead.stageId),
      listId: lead.listId ? String(lead.listId) : null,
      ownerId: lead.ownerId ? String(lead.ownerId) : null,
      leadSourceId: lead.leadSourceId ? String(lead.leadSourceId) : null,
      formId: lead.formId ? String(lead.formId) : null,
      score: lead.score,
      status: lead.status,
      temperature: lead.temperature,
      priority: lead.priority,
      notes: lead.notes ?? null,
      customFields: lead.customFields,
      tags: (lead.tags ?? []).filter((t): t is NonNullable<typeof t> => t !== null).map((t) => ({
        id: String(t._id),
        name: t.name,
        color: t.color,
      })),
      owner: lead.owner ? {
        id: String(lead.owner._id),
        name: lead.owner.name,
        avatarUrl: lead.owner.avatarUrl,
      } : undefined,
      leadSource: lead.leadSource ? {
        id: String(lead.leadSource._id),
        name: lead.leadSource.name,
      } : undefined,
      stage: lead.stage ? {
        id: String(lead.stage._id),
        name: lead.stage.name,
        order: lead.stage.order,
        color: lead.stage.color,
        isConvertible: lead.stage.isConvertible,
      } : undefined,
      createdAt: new Date(lead.createdAt).toISOString(),
      updatedAt: new Date(lead.updatedAt).toISOString(),
      convertedAt: lead.convertedAt ? new Date(lead.convertedAt).toISOString() : null,
      convertedToContactId: lead.convertedToContactId ? String(lead.convertedToContactId) : null,
      convertedToDealId: lead.convertedToDealId ? String(lead.convertedToDealId) : null,
      lostReason: (lead as any).lostReason ?? null,
      lostReasonOther: (lead as any).lostReasonOther ?? null,
      lostAt: (lead as any).lostAt ? new Date((lead as any).lostAt).toISOString() : null,
      snoozeUntil: (lead as any).snoozeUntil ? new Date((lead as any).snoozeUntil).toISOString() : null,
      snoozeReason: (lead as any).snoozeReason ?? null,
    }));
  }, [leadsData]);

  const stages = useMemo<LeadStage[]>(() => {
    if (!stagesData) return [];
    return stagesData.map((stage) => ({
      id: String(stage._id),
      name: stage.name,
      order: stage.order,
      color: stage.color,
      isDefault: stage.isDefault,
      isConvertible: stage.isConvertible,
    }));
  }, [stagesData]);

  const loading = leadsData === undefined || stagesData === undefined;
  const error = createError || updateError || convertContactError || convertDealError;

  const createLead = async (data: Partial<Lead>) => {
    try {
      if (!data.stageId) {
        return { success: false, error: 'Stage ID is required' };
      }
      await createLeadMutation({
        firstName: data.firstName ?? undefined,
        lastName: data.lastName ?? undefined,
        email: data.email ?? undefined,
        phone: data.phone ?? undefined,
        company: data.company ?? undefined,
        jobTitle: data.jobTitle ?? undefined,
        website: data.website ?? undefined,
        stageId: data.stageId as Id<"leadStages">,
        ownerId: data.ownerId ? data.ownerId as Id<"users"> : undefined,
        leadSourceId: data.leadSourceId ? data.leadSourceId as Id<"leadSources"> : undefined,
        score: data.score,
        temperature: data.temperature,
        priority: data.priority,
        notes: data.notes ?? undefined,
        customFields: data.customFields as Record<string, unknown> | undefined,
        tagIds: data.tags?.map((t) => t.id as Id<"tags">),
      });
      return { success: true, error: null };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to create lead' };
    }
  };

  const updateLead = async (id: string, updates: Partial<Lead>) => {
    try {
      await updateLeadMutation(id as Id<"leads">, {
        firstName: updates.firstName ?? undefined,
        lastName: updates.lastName ?? undefined,
        email: updates.email ?? undefined,
        phone: updates.phone ?? undefined,
        company: updates.company ?? undefined,
        jobTitle: updates.jobTitle ?? undefined,
        website: updates.website ?? undefined,
        stageId: updates.stageId ? updates.stageId as Id<"leadStages"> : undefined,
        ownerId: updates.ownerId ? updates.ownerId as Id<"users"> : undefined,
        leadSourceId: updates.leadSourceId ? updates.leadSourceId as Id<"leadSources"> : undefined,
        score: updates.score,
        temperature: updates.temperature,
        priority: updates.priority,
        notes: updates.notes ?? undefined,
        customFields: updates.customFields as Record<string, unknown> | undefined,
        tagIds: updates.tags?.map((t) => t.id as Id<"tags">),
      });
      return { success: true, error: null };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to update lead' };
    }
  };

  const moveLead = async (id: string, stageId: string) => {
    try {
      await moveLeadMutation(id as Id<"leads">, stageId as Id<"leadStages">);
      return { success: true, error: null };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to move lead' };
    }
  };

  const updateLeadScore = async (id: string, score: number) => {
    try {
      await updateScoreMutation(id as Id<"leads">, score);
      return { success: true, error: null };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to update score' };
    }
  };

  const deleteLead = async (id: string) => {
    try {
      await deleteLeadMutation(id as Id<"leads">);
      return { success: true, error: null };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to delete lead' };
    }
  };

  const convertToContact = async (id: string, options?: Record<string, unknown>) => {
    try {
      await convertContactMutation(id as Id<"leads">, {
        accountId: options?.accountId ? options.accountId as Id<"accounts"> : undefined,
        createNewAccount: options?.createNewAccount as boolean | undefined,
        accountName: options?.accountName as string | undefined,
      });
      return { success: true, error: null };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to convert lead' };
    }
  };

  const convertToDeal = async (id: string, options?: Record<string, unknown>) => {
    try {
      if (!options?.dealName || !options?.dealStageId) {
        return { success: false, error: 'Deal name and stage are required' };
      }
      await convertDealMutation(id as Id<"leads">, {
        accountId: options?.accountId ? options.accountId as Id<"accounts"> : undefined,
        createNewAccount: options?.createNewAccount as boolean | undefined,
        accountName: options?.accountName as string | undefined,
        dealName: options.dealName as string,
        dealValue: options?.dealValue as number | undefined,
        dealStageId: options.dealStageId as Id<"dealStages">,
        expectedCloseDate: options?.expectedCloseDate as number | undefined,
      });
      return { success: true, error: null };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to convert lead' };
    }
  };

  const createTag = async (tagData: { name: string; color?: string }) => {
    try {
      const tagId = await createTagMutation({
        name: tagData.name,
        color: tagData.color ?? '#6B7280',
      });
      return { 
        success: true, 
        tag: { id: String(tagId), name: tagData.name, color: tagData.color ?? '#6B7280' } as LeadTag 
      };
    } catch {
      return { success: false, tag: null as LeadTag | null };
    }
  };

  const fetchTags = async () => {
    if (!tagsData) return [] as LeadTag[];
    return tagsData.map((t: { _id: Id<"tags">; name: string; color: string }) => ({
      id: String(t._id),
      name: t.name,
      color: t.color,
    })) as LeadTag[];
  };

  const updateLeadTags = async (leadId: string, tagIds: string[]) => {
    try {
      await updateLeadMutation(leadId as Id<"leads">, {
        tagIds: tagIds.map((id) => id as Id<"tags">),
      });
      return { success: true, error: null };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Failed to update tags' };
    }
  };

  return {
    leads,
    stages,
    loading: loading || createLoading || updateLoading || moveLoading || scoreLoading || deleteLoading || convertContactLoading || convertDealLoading || createTagLoading,
    error,
    fetchLeads: async () => ({ data: leads, error: null }),
    fetchStages: async () => stages,
    createLead,
    updateLead,
    moveLead,
    updateLeadScore,
    deleteLead,
    convertToContact,
    convertToDeal,
    createTag,
    fetchTags,
    updateLeadTags,
  };
}
