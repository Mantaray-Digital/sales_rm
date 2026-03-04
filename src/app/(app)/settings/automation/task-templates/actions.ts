'use server';

import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api-client';

export interface TaskTemplate {
  id: string;
  organizationId: string;
  title: string;
  description?: string;
  defaultPriority: 'HIGH' | 'MEDIUM' | 'LOW';
  defaultDuration?: number;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    name: string;
  };
}

export async function getTaskTemplates() {
  try {
    const templates = await api.get<TaskTemplate[]>('/task-templates');
    return { success: true, data: templates };
  } catch (error: any) {
    console.error('Get task templates error:', error);
    return { success: false, error: error.message || 'Failed to get task templates' };
  }
}

export async function getTaskTemplate(id: string) {
  try {
    const template = await api.get<TaskTemplate>(`/task-templates/${id}`);
    return { success: true, data: template };
  } catch (error: any) {
    console.error('Get task template error:', error);
    return { success: false, error: error.message || 'Failed to get task template' };
  }
}

export async function createTaskTemplate(data: {
  title: string;
  description?: string;
  defaultPriority?: 'HIGH' | 'MEDIUM' | 'LOW';
  defaultDuration?: number;
}) {
  try {
    const template = await api.post<TaskTemplate>('/task-templates', data);
    revalidatePath('/settings/automation/task-templates');
    revalidatePath('/settings/automation/playbooks');
    return { success: true, data: template };
  } catch (error: any) {
    console.error('Create task template error:', error);
    return { success: false, error: error.message || 'Failed to create task template' };
  }
}

export async function updateTaskTemplate(
  id: string,
  data: {
    title?: string;
    description?: string;
    defaultPriority?: 'HIGH' | 'MEDIUM' | 'LOW';
    defaultDuration?: number;
  }
) {
  try {
    const template = await api.patch<TaskTemplate>(`/task-templates/${id}`, data);
    revalidatePath('/settings/automation/task-templates');
    revalidatePath('/settings/automation/playbooks');
    return { success: true, data: template };
  } catch (error: any) {
    console.error('Update task template error:', error);
    return { success: false, error: error.message || 'Failed to update task template' };
  }
}

export async function deleteTaskTemplate(id: string) {
  try {
    await api.delete(`/task-templates/${id}`);
    revalidatePath('/settings/automation/task-templates');
    revalidatePath('/settings/automation/playbooks');
    return { success: true };
  } catch (error: any) {
    console.error('Delete task template error:', error);
    return { success: false, error: error.message || 'Failed to delete task template' };
  }
}
