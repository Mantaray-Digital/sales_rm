import { Skeleton } from '@/components/ui/Skeleton';

export function PipelineSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex justify-between items-center">
          <div>
            <Skeleton variant="text" width="200px" height="2.5rem" />
            <Skeleton variant="text" width="300px" height="1rem" className="mt-2" />
          </div>
          <Skeleton variant="text" width="150px" height="2.5rem" />
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="card" height="80px" />
          ))}
        </div>

        {/* Pipeline columns */}
        <div className="flex gap-4 overflow-x-auto pb-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex-shrink-0 w-72">
              <Skeleton variant="card" height="400px" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
