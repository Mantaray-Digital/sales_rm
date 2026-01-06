import { PipelineClient } from './PipelineClient';
import { api } from '@/lib/api-client';
import { auth } from '@/auth';

interface PageProps {
  searchParams: Promise<{ deal?: string }>;
}

export default async function PipelinePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const initialDealId = params.deal || null;
  try {
    // Get user session for role check
    const session = await auth();
    const userRole = session?.user?.role || 'REP';
    const isAdmin = userRole === 'ADMIN';

    // Fetch deals grouped by stage (pipeline view)
    const [pipelineData, stagesResponse, tagsResponse, contactsResponse, accountsResponse, wonReasonsResponse, lostReasonsResponse, closedDealsResponse] =
      await Promise.all([
        api.get<any[]>('/deals/pipeline').catch(() => []),
        api.get<any[]>('/deal-stages').catch(() => []),
        api.get<any[]>('/tags').catch(() => []),
        api.get<{ data: any[] }>('/contacts', { limit: 100 }).catch(() => ({ data: [] })),
        api.get<{ data: any[] }>('/accounts', { limit: 100 }).catch(() => ({ data: [] })),
        api.get<any[]>('/reasons/won').catch(() => []),
        api.get<any[]>('/reasons/lost').catch(() => []),
        api.get<{ data: any[] }>('/deals', { status: 'WON,LOST', limit: 100 }).catch(() => ({ data: [] })),
      ]);

    // Handle various response formats
    const stages = Array.isArray(stagesResponse) ? stagesResponse : [];
    const tags = Array.isArray(tagsResponse) ? tagsResponse : [];
    const contacts = contactsResponse?.data || [];
    const accounts = accountsResponse?.data || [];
    const wonReasons = Array.isArray(wonReasonsResponse) ? wonReasonsResponse : [];
    const lostReasons = Array.isArray(lostReasonsResponse) ? lostReasonsResponse : [];
    const closedDealsRaw = closedDealsResponse?.data || [];

    // Transform pipeline data to component format (with color for stage management)
    const dealStages = stages.map((stage: any) => ({
      id: stage.id,
      name: stage.name,
      probability: stage.probability,
      order: stage.order,
      color: stage.color || '#6366f1',
      isDefault: stage.isDefault || false,
    }));

    // Flatten deals from pipeline response
    const pipelineArray = Array.isArray(pipelineData) ? pipelineData : [];
    const allDeals: any[] = [];
    let totalValue = 0;
    let weightedValue = 0;

    pipelineArray.forEach((stageData: any) => {
      if (stageData.deals && Array.isArray(stageData.deals)) {
        stageData.deals.forEach((deal: any) => {
          allDeals.push({
            id: deal.id,
            title: deal.name,
            value: Number(deal.value) || 0,
            status: 'OPEN', // Active pipeline deals are always OPEN
            stageId: deal.stageId,
            probability: deal.probability || 0,
            weightedValue: Number(deal.weightedValue) || 0,
            contactId: deal.contactId,
            contactName: deal.contact?.name || 'Unknown Contact',
            accountId: deal.accountId,
            accountName: deal.account?.name || 'Unknown Account',
            owner: deal.owner?.name || 'Unassigned',
            tags: [], // TODO: Add deal tags
            expectedCloseDate: deal.expectedCloseDate,
            nextActivity: null, // TODO: Get from activities
            lastContactedAt: deal.lastActivityAt || deal.createdAt,
            createdAt: deal.createdAt,
          });
        });
        totalValue += stageData.totalValue || 0;
        weightedValue += stageData.weightedValue || 0;
      }
    });

    // Transform closed deals
    const closedDeals = closedDealsRaw.map((deal: any) => ({
      id: deal.id,
      title: deal.name,
      value: Number(deal.value) || 0,
      status: deal.status,
      stageId: deal.stageId,
      probability: deal.probability || 0,
      weightedValue: Number(deal.weightedValue) || 0,
      contactId: deal.contactId,
      contactName: deal.contact?.name || 'Unknown Contact',
      accountId: deal.accountId,
      accountName: deal.account?.name || 'Unknown Account',
      owner: deal.owner?.name || 'Unassigned',
      actualCloseDate: deal.actualCloseDate,
      wonReason: deal.wonReason?.name || null,
      lostReason: deal.lostReason?.name || null,
      createdAt: deal.createdAt,
    }));

    // Calculate metrics
    const wonDealsCount = closedDeals.filter((d: any) => d.status === 'WON').length;
    const lostDealsCount = closedDeals.filter((d: any) => d.status === 'LOST').length;
    const totalClosed = wonDealsCount + lostDealsCount;
    const winRate = totalClosed > 0 ? Math.round((wonDealsCount / totalClosed) * 100) : 0;

    const pipelineMetrics = {
      totalValue,
      weightedValue,
      dealCount: allDeals.length,
      activeDeals: allDeals.length,
      wonDeals: wonDealsCount,
      lostDeals: lostDealsCount,
      winRate,
    };

    return (
      <PipelineClient
        dealStages={dealStages}
        deals={allDeals}
        closedDeals={closedDeals}
        contacts={contacts.map((c: any) => ({
          id: c.id,
          name: c.name,
          email: c.email,
          company: c.account?.name || '',
        }))}
        accounts={accounts.map((a: any) => ({
          id: a.id,
          name: a.name,
          industry: a.industry || '',
        }))}
        tags={tags.map((t: any) => ({
          id: t.id,
          name: t.name,
          color: t.color,
        }))}
        wonReasons={wonReasons.map((r: any) => ({
          id: r.id,
          name: r.name,
          category: r.category || undefined,
        }))}
        lostReasons={lostReasons.map((r: any) => ({
          id: r.id,
          name: r.name,
          category: r.category || undefined,
        }))}
        pipelineMetrics={pipelineMetrics}
        isAdmin={isAdmin}
        initialDealId={initialDealId}
      />
    );
  } catch (error) {
    console.error('Failed to load pipeline page:', error);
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
            Failed to Load Pipeline
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            {error instanceof Error ? error.message : 'An error occurred'}
          </p>
        </div>
      </div>
    );
  }
}
