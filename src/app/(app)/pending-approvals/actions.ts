'use server';

import { api } from '@/lib/api-client';
import { revalidatePath } from 'next/cache';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
export type ApprovalEntity = 'CONTACT' | 'ACCOUNT' | 'DEAL' | 'ACTIVITY';
export type ApprovalAction = 'CREATE' | 'UPDATE' | 'DELETE';

export interface PendingApproval {
  id: string;
  entityType: ApprovalEntity;
  entityId: string | null;
  actionType: ApprovalAction;
  payload: Record<string, any>;
  previousData: Record<string, any> | null;
  status: ApprovalStatus;
  reviewNote: string | null;
  createdAt: string;
  expiresAt: string | null;
  reviewedAt: string | null;
  approvalRule: {
    id: string;
    name: string;
  };
  requester: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
  approver: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
}

export async function getPendingApprovals(status?: ApprovalStatus): Promise<PendingApproval[]> {
  const params = status ? { status } : {};
  const response = await api.get<{ data: PendingApproval[] } | PendingApproval[]>('/pending-approvals', params);
  // Handle both wrapped { data: [...] } and unwrapped [...] responses for safety
  return Array.isArray(response) ? response : (response?.data ?? []);
}

export async function getPendingApproval(id: string): Promise<PendingApproval> {
  return api.get<PendingApproval>(`/pending-approvals/${id}`);
}

export async function approveRequest(
  id: string,
  note?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.post(`/pending-approvals/${id}/approve`, { note });
    revalidatePath('/pending-approvals');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to approve' };
  }
}

export async function rejectRequest(
  id: string,
  note: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.post(`/pending-approvals/${id}/reject`, { note });
    revalidatePath('/pending-approvals');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to reject' };
  }
}

export async function cancelRequest(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await api.delete(`/pending-approvals/${id}`);
    revalidatePath('/pending-approvals');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to cancel' };
  }
}

export async function getPendingCount(): Promise<number> {
  const result = await api.get<{ count: number }>('/pending-approvals/count');
  return result.count;
}
