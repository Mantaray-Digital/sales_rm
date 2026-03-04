'use server';

import { api } from '@/lib/api-client';
import { revalidatePath } from 'next/cache';

export type ApprovalEntity = 'CONTACT' | 'ACCOUNT' | 'DEAL' | 'ACTIVITY';
export type ApprovalAction = 'CREATE' | 'UPDATE' | 'DELETE';

export interface ApprovalRule {
  id: string;
  name: string;
  entityType: ApprovalEntity;
  actionType: ApprovalAction;
  teamId: string | null;
  conditions: {
    field?: string;
    operator?: string;
    value?: any;
  } | null;
  isEnabled: boolean;
  createdAt: string;
  team?: { id: string; name: string } | null;
  createdBy?: { id: string; name: string };
}

export interface Team {
  id: string;
  name: string;
}

export interface CreateApprovalRuleDto {
  name: string;
  entityType: ApprovalEntity;
  actionType: ApprovalAction;
  teamId?: string;
  conditions?: {
    field: string;
    operator: string;
    value: any;
  };
  isEnabled?: boolean;
}

export interface UpdateApprovalRuleDto {
  name?: string;
  conditions?: {
    field: string;
    operator: string;
    value: any;
  } | null;
  isEnabled?: boolean;
}

export async function getApprovalRules(includeDisabled = true): Promise<ApprovalRule[]> {
  return api.get<ApprovalRule[]>('/approval-rules', { includeDisabled });
}

export async function getTeams(): Promise<Team[]> {
  return api.get<Team[]>('/teams');
}

export async function createApprovalRule(
  dto: CreateApprovalRuleDto
): Promise<{ success: boolean; data?: ApprovalRule; error?: string }> {
  try {
    const data = await api.post<ApprovalRule>('/approval-rules', dto);
    revalidatePath('/settings/approval-rules');
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to create rule' };
  }
}

export async function updateApprovalRule(
  id: string,
  dto: UpdateApprovalRuleDto
): Promise<{ success: boolean; data?: ApprovalRule; error?: string }> {
  try {
    const data = await api.patch<ApprovalRule>(`/approval-rules/${id}`, dto);
    revalidatePath('/settings/approval-rules');
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to update rule' };
  }
}

export async function deleteApprovalRule(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/approval-rules/${id}`);
    revalidatePath('/settings/approval-rules');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to delete rule' };
  }
}

export async function toggleApprovalRule(
  id: string,
  isEnabled: boolean
): Promise<{ success: boolean; data?: ApprovalRule; error?: string }> {
  return updateApprovalRule(id, { isEnabled });
}
