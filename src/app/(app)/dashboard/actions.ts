'use server';

import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api-client';

export async function completeTask(taskId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await api.patch(`/tasks/${taskId}`, {
      status: 'COMPLETED',
    });
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error: any) {
    console.error('Failed to complete task:', error);
    return { success: false, error: error.message || 'Failed to complete task' };
  }
}
