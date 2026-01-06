import { ActivitiesClient } from './ActivitiesClient';
import { getActivities, getDeletedActivities } from './actions';
import { api } from '@/lib/api-client';

export default async function ActivitiesPage() {
  const [activitiesResult, deletedActivitiesResult, dealsResponse, contactsResponse] = await Promise.all([
    getActivities({ limit: 50 }),
    getDeletedActivities({ limit: 50 }),
    api.get<any[]>('/deals/pipeline').catch(() => []),
    api.get<{ data: any[] }>('/contacts').catch(() => ({ data: [] })),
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

  // Extract contacts
  const contactsData = contactsResponse?.data || [];
  const contacts: { id: string; name: string }[] = contactsData.map((c: any) => ({
    id: c.id,
    name: c.name,
  }));

  return (
    <ActivitiesClient
      initialActivities={activitiesResult.success ? activitiesResult.data || [] : []}
      initialDeletedActivities={deletedActivitiesResult.success ? deletedActivitiesResult.data || [] : []}
      deals={deals}
      contacts={contacts}
    />
  );
}
