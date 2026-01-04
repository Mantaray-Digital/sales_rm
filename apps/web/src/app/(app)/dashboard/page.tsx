import { Dashboard } from '@/components/sections/dashboard/Dashboard';
import { api } from '@/lib/api-client';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  try {
    const stats = await api.get('/dashboard/stats');

    // Check for empty state
    const isEmpty =
      stats.pipelineMetrics.dealCount === 0 &&
      stats.tasks.length === 0 &&
      stats.activities.length === 0;

    if (isEmpty) {
      return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
          <div className="max-w-2xl mx-auto px-6 py-12 text-center">
            <div className="mb-8">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-orange-600 dark:text-orange-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  />
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-3">
                Welcome to SalesRM!
              </h2>
              <p className="text-lg text-zinc-600 dark:text-zinc-400 mb-8">
                Get started by creating your first contact or deal to begin tracking
                your sales pipeline.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/contacts"
                className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Add Contact
              </a>
              <a
                href="/pipeline"
                className="px-6 py-3 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Create Deal
              </a>
            </div>
          </div>
        </div>
      );
    }

    return (
      <Dashboard
        pipelineMetrics={stats.pipelineMetrics}
        performanceMetrics={stats.performanceMetrics}
        dealStages={stats.dealStages}
        deals={stats.deals}
        tasks={stats.tasks}
        activities={stats.activities}
        atRiskAlerts={stats.atRiskAlerts}
        timePeriod="month"
        onTimePeriodChange={(period) => {
          console.log('Time period changed:', period);
          // TODO: Implement time period filtering with URL params
        }}
        onViewDeal={(dealId) => {
          console.log('View deal:', dealId);
          // TODO: Navigate to deal detail page
        }}
        onViewTask={(taskId) => {
          console.log('View task:', taskId);
          // TODO: Navigate to task detail page
        }}
        onViewActivity={(activityId) => {
          console.log('View activity:', activityId);
          // TODO: Navigate to activity detail page
        }}
        onViewAlert={(alertId) => {
          console.log('View alert:', alertId);
          // TODO: Navigate to alert detail
        }}
        onCompleteTask={async (taskId) => {
          console.log('Complete task:', taskId);
          // TODO: Implement server action to complete task
        }}
        onCreateDeal={() => {
          console.log('Create deal');
          // TODO: Navigate to create deal page
        }}
        onCreateContact={() => {
          console.log('Create contact');
          // TODO: Navigate to create contact page
        }}
        onCreateTask={() => {
          console.log('Create task');
          // TODO: Navigate to create task page
        }}
        onLogActivity={() => {
          console.log('Log activity');
          // TODO: Navigate to log activity page
        }}
        onViewPipeline={() => {
          console.log('View pipeline');
          // TODO: Navigate to pipeline page
        }}
        onViewAnalytics={() => {
          console.log('View analytics');
          // TODO: Navigate to analytics page
        }}
      />
    );
  } catch (error) {
    console.error('Failed to load dashboard:', error);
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
            Failed to Load Dashboard
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            {error instanceof Error ? error.message : 'An error occurred'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-medium rounded-lg transition-colors"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }
}
