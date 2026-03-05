import { Skeleton } from '@/components/ui/Skeleton';

export function ActivitiesSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex justify-between items-center">
          <Skeleton variant="text" width="200px" height="2.5rem" />
          <Skeleton variant="text" width="150px" height="2.5rem" />
        </div>

        {/* Filters */}
        <div className="mb-6 flex gap-4">
          <Skeleton variant="text" width="200px" height="2.5rem" />
          <Skeleton variant="text" width="150px" height="2.5rem" />
          <Skeleton variant="text" width="150px" height="2.5rem" />
        </div>

        {/* Activity list */}
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} variant="card" height="80px" />
          ))}
        </div>
      </div>
    </div>
  );
}
