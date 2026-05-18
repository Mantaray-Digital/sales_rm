import { Skeleton } from '@/components/ui/Skeleton';

export default function PendingApprovalsLoading() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pl-16 lg:pl-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <Skeleton variant="text" width="180px" height="2rem" />
                <Skeleton variant="text" width="30px" height="1.5rem" className="rounded-full" />
              </div>
              <Skeleton variant="text" width="250px" height="1rem" className="mt-2" />
            </div>
          </div>
          {/* Filter tabs */}
          <div className="flex gap-2 mt-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} variant="text" width="80px" height="2rem" className="rounded-lg" />
            ))}
          </div>
        </div>
      </div>

      {/* Approvals List */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4"
            >
              <div className="flex items-start gap-4">
                <Skeleton variant="avatar" width="40px" height="40px" />
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Skeleton variant="text" width="280px" height="1rem" />
                      <Skeleton variant="text" width="200px" height="0.75rem" className="mt-2" />
                    </div>
                    <Skeleton variant="text" width="70px" height="1.25rem" className="rounded-full" />
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <Skeleton variant="text" width="100px" height="2rem" className="rounded-lg" />
                    <Skeleton variant="text" width="80px" height="2rem" className="rounded-lg" />
                    <Skeleton variant="text" width="80px" height="2rem" className="rounded-lg" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
