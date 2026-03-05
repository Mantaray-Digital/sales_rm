'use client';

export {
  useActivities,
  useActivity,
  useContactActivities,
  useDealActivities,
  useCreateActivity,
  useUpdateActivity,
  useDeleteActivity,
} from './convex/useActivities';

type StubResult = { success: boolean; error?: string };

export async function createActivity(_data: {
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
  subject: string;
  description?: string;
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  duration?: number;
  occurredAt?: string;
  dealId?: string;
  contactId?: string;
}): Promise<StubResult> {
  console.warn('createActivity: This is a stub function. Use useCreateActivity hook instead.');
  return { success: false, error: 'Use useCreateActivity hook instead' };
}
