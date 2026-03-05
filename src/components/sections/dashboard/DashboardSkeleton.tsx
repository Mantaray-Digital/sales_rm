import { Skeleton } from '@/components/ui/Skeleton';

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Skeleton variant="text" width="200px" height="2.5rem" />
          <Skeleton variant="text" width="400px" height="1rem" className="mt-2" />
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="card" height="120px" />
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pipeline Section */}
          <div className="lg:col-span-2">
            <Skeleton variant="card" height="400px" />
          </div>

          {/* Tasks Section */}
          <div>
            <Skeleton variant="card" height="400px" />
          </div>
        </div>

        {/* Activities Section */}
        <div className="mt-6">
          <Skeleton variant="card" height="300px" />
        </div>
      </div>
    </div>
  );
}
