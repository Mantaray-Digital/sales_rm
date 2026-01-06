import { ActivitiesClient } from './ActivitiesClient';
import { getActivities } from './actions';
import { api } from '@/lib/api-client';

export default async function ActivitiesPage() {
  const [activitiesResult, dealsResponse] = await Promise.all([
    getActivities({ limit: 50 }),
    api.get<any[]>('/deals/pipeline').catch(() => []),
  ]);

  // Extract deals from pipeline response
  const pipelineArray = Array.isArray(dealsResponse) ? dealsResponse : [];
  const deals: { id: string; name: string }[] = [];
  pipelineArray.forEach((stageData: any) => {
    if (stageData.deals && Array.isArray(stageData.deals)) {
      stageData.deals.forEach((deal: any) => {
        deals.push({ id: deal.id, name: deal.name });
      });
    }
  });

  return (
    <ActivitiesClient
      initialActivities={activitiesResult.success ? activitiesResult.data || [] : []}
      deals={deals}
    />
  );
}
