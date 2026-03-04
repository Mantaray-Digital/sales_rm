import { PlaybooksClient } from './PlaybooksClient';
import { PlaybooksFeatureGate } from './PlaybooksFeatureGate';
import { api } from '@/lib/api-client';
import type { Playbook, TaskTemplate } from './actions';

interface DealStage {
  id: string;
  name: string;
  color: string;
  probability: number;
  order: number;
}

// Force dynamic rendering since we use headers() for auth
export const dynamic = 'force-dynamic';

export default async function PlaybooksPage() {
  try {
    const [playbooks, dealStages, taskTemplates] = await Promise.all([
      api.get<Playbook[]>('/playbooks', { includeInactive: true }),
      api.get<DealStage[]>('/deal-stages'),
      api.get<TaskTemplate[]>('/task-templates'),
    ]);

    return (
      <PlaybooksFeatureGate>
        <PlaybooksClient
          playbooks={playbooks}
          dealStages={dealStages}
          taskTemplates={taskTemplates}
        />
      </PlaybooksFeatureGate>
    );
  } catch (error) {
    console.error('Failed to load playbooks page:', error);
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md mx-auto px-6 py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-red-600 dark:text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Failed to Load Playbooks
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            {error instanceof Error ? error.message : 'An error occurred'}
          </p>
        </div>
      </div>
    );
  }
}
