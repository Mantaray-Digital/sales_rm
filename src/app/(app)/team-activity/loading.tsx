import { Skeleton } from '@/components/ui/Skeleton';

export default function TeamActivityLoading() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pl-16 lg:pl-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <Skeleton variant="text" width="200px" height="2rem" />
              <Skeleton variant="text" width="280px" height="1rem" className="mt-2" />
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <Skeleton variant="text" width="120px" height="2.5rem" />
              <Skeleton variant="text" width="100px" height="2.5rem" />
              <Skeleton variant="avatar" width="40px" height="40px" />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Summary Cards - 3 columns */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                <Skeleton variant="avatar" width="16px" height="16px" />
                <Skeleton variant="text" width="120px" height="1rem" />
              </div>
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((j) => (
                  <div key={j} className="flex items-center justify-between">
                    <Skeleton variant="text" width="100px" height="0.875rem" />
                    <Skeleton variant="text" width="30px" height="0.875rem" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Activity Feed */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
            <Skeleton variant="text" width="120px" height="1.25rem" />
            <Skeleton variant="text" width="100px" height="0.875rem" className="mt-1" />
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="px-5 py-4">
                <div className="flex items-start gap-3">
                  <Skeleton variant="avatar" width="32px" height="32px" />
                  <div className="flex-1">
                    <Skeleton variant="text" width="300px" height="1rem" />
                    <Skeleton variant="text" width="200px" height="0.75rem" className="mt-2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
