import { Skeleton } from '@/components/ui/Skeleton';

export default function PipelineLoading() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex justify-between items-center">
          <Skeleton variant="text" width="200px" height="2.5rem" />
          <Skeleton variant="text" width="150px" height="2.5rem" />
        </div>

        {/* Pipeline Board */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white dark:bg-zinc-900 rounded-lg shadow p-4">
              <Skeleton variant="text" width="150px" height="2rem" />
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((j) => (
                  <Skeleton key={j} variant="card" height="120px" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
