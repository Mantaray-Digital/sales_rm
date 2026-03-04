'use server';

import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api-client';

// Types
export interface TaskTemplate {
  id: string;
  title: string;
  description?: string;
  defaultPriority: 'HIGH' | 'MEDIUM' | 'LOW';
  defaultDuration?: number;
}

export interface PlaybookStep {
  id: string;
  stageConfigId: string;
  taskTemplateId: string;
  order: number;
  dueOffsetMinutes: number;
  relativeTo: 'STAGE_ENTRY' | 'PREVIOUS_STEP';
  taskTemplate: TaskTemplate;
}

export interface PlaybookStageConfig {
  id: string;
  playbookId: string;
  dealStageId: string;
  order: number;
  dealStage: {
    id: string;
    name: string;
    color: string;
    probability: number;
  };
  steps: PlaybookStep[];
}

export interface Playbook {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    name: string;
  };
  stageConfigs: PlaybookStageConfig[];
}

// Playbook CRUD
export async function getPlaybooks(includeInactive = false) {
  try {
    const playbooks = await api.get<Playbook[]>('/playbooks', { includeInactive });
    return { success: true, data: playbooks };
  } catch (error: any) {
    console.error('Get playbooks error:', error);
    return { success: false, error: error.message || 'Failed to get playbooks' };
  }
}

export async function getPlaybook(id: string) {
  try {
    const playbook = await api.get<Playbook>(`/playbooks/${id}`);
    return { success: true, data: playbook };
  } catch (error: any) {
    console.error('Get playbook error:', error);
    return { success: false, error: error.message || 'Failed to get playbook' };
  }
}

export async function createPlaybook(data: {
  name: string;
  description?: string;
  isActive?: boolean;
}) {
  try {
    const playbook = await api.post<Playbook>('/playbooks', data);
    revalidatePath('/settings/automation/playbooks');
    return { success: true, data: playbook };
  } catch (error: any) {
    console.error('Create playbook error:', error);
    return { success: false, error: error.message || 'Failed to create playbook' };
  }
}

export async function updatePlaybook(
  id: string,
  data: { name?: string; description?: string; isActive?: boolean }
) {
  try {
    const playbook = await api.patch<Playbook>(`/playbooks/${id}`, data);
    revalidatePath('/settings/automation/playbooks');
    return { success: true, data: playbook };
  } catch (error: any) {
    console.error('Update playbook error:', error);
    return { success: false, error: error.message || 'Failed to update playbook' };
  }
}

export async function deletePlaybook(id: string) {
  try {
    await api.delete(`/playbooks/${id}`);
    revalidatePath('/settings/automation/playbooks');
    return { success: true };
  } catch (error: any) {
    console.error('Delete playbook error:', error);
    return { success: false, error: error.message || 'Failed to delete playbook' };
  }
}

export async function clonePlaybook(id: string, name: string) {
  try {
    const playbook = await api.post<Playbook>(`/playbooks/${id}/clone`, { name });
    revalidatePath('/settings/automation/playbooks');
    return { success: true, data: playbook };
  } catch (error: any) {
    console.error('Clone playbook error:', error);
    return { success: false, error: error.message || 'Failed to clone playbook' };
  }
}

// Stage Config management
export async function addStageConfig(
  playbookId: string,
  data: { dealStageId: string; order: number }
) {
  try {
    const config = await api.post<PlaybookStageConfig>(
      `/playbooks/${playbookId}/stages`,
      data
    );
    revalidatePath('/settings/automation/playbooks');
    return { success: true, data: config };
  } catch (error: any) {
    console.error('Add stage config error:', error);
    return { success: false, error: error.message || 'Failed to add stage' };
  }
}

export async function removeStageConfig(configId: string) {
  try {
    await api.delete(`/playbooks/stage-configs/${configId}`);
    revalidatePath('/settings/automation/playbooks');
    return { success: true };
  } catch (error: any) {
    console.error('Remove stage config error:', error);
    return { success: false, error: error.message || 'Failed to remove stage' };
  }
}

// Step management
export async function addStep(
  stageConfigId: string,
  data: {
    taskTemplateId: string;
    order: number;
    dueOffsetMinutes: number;
    relativeTo?: 'STAGE_ENTRY' | 'PREVIOUS_STEP';
  }
) {
  try {
    const step = await api.post<PlaybookStep>(
      `/playbooks/stage-configs/${stageConfigId}/steps`,
      data
    );
    revalidatePath('/settings/automation/playbooks');
    return { success: true, data: step };
  } catch (error: any) {
    console.error('Add step error:', error);
    return { success: false, error: error.message || 'Failed to add step' };
  }
}

export async function updateStep(
  stepId: string,
  data: {
    order?: number;
    dueOffsetMinutes?: number;
    relativeTo?: 'STAGE_ENTRY' | 'PREVIOUS_STEP';
  }
) {
  try {
    const step = await api.patch<PlaybookStep>(`/playbooks/steps/${stepId}`, data);
    revalidatePath('/settings/automation/playbooks');
    return { success: true, data: step };
  } catch (error: any) {
    console.error('Update step error:', error);
    return { success: false, error: error.message || 'Failed to update step' };
  }
}

export async function removeStep(stepId: string) {
  try {
    await api.delete(`/playbooks/steps/${stepId}`);
    revalidatePath('/settings/automation/playbooks');
    return { success: true };
  } catch (error: any) {
    console.error('Remove step error:', error);
    return { success: false, error: error.message || 'Failed to remove step' };
  }
}

export async function reorderSteps(
  stageConfigId: string,
  steps: { id: string; order: number }[]
) {
  try {
    await api.post(`/playbooks/stage-configs/${stageConfigId}/steps/reorder`, {
      steps,
    });
    revalidatePath('/settings/automation/playbooks');
    return { success: true };
  } catch (error: any) {
    console.error('Reorder steps error:', error);
    return { success: false, error: error.message || 'Failed to reorder steps' };
  }
}

// Task Templates (for step creation)
export async function getTaskTemplates() {
  try {
    const templates = await api.get<TaskTemplate[]>('/task-templates');
    return { success: true, data: templates };
  } catch (error: any) {
    console.error('Get task templates error:', error);
    return { success: false, error: error.message || 'Failed to get task templates' };
  }
}

// Deal Stages (for stage config)
export async function getDealStages() {
  try {
    const stages = await api.get<
      { id: string; name: string; color: string; probability: number; order: number }[]
    >('/deal-stages');
    return { success: true, data: stages };
  } catch (error: any) {
    console.error('Get deal stages error:', error);
    return { success: false, error: error.message || 'Failed to get deal stages' };
  }
}
