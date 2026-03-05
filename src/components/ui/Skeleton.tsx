import { cn } from '@/lib/utils';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'card' | 'table' | 'avatar';
  width?: string | number;
  height?: string | number;
  lines?: number;
}

export function Skeleton({
  className,
  variant = 'text',
  width,
  height,
  lines = 1,
  ...props
}: SkeletonProps) {
  if (variant === 'text') {
    return (
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'animate-pulse rounded bg-gray-200 dark:bg-gray-700',
              className
            )}
            style={{
              width: width || (i === lines - 1 ? '60%' : '100%'),
              height: height || '1rem',
            }}
            {...props}
          />
        ))}
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div
        className={cn(
          'animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700',
          className
        )}
        style={{ width: width || '100%', height: height || '200px' }}
        {...props}
      />
    );
  }

  if (variant === 'table') {
    return (
      <div className={cn('space-y-3', className)} {...props}>
        {/* Header row */}
        <div className="flex gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton
              key={`header-${i}`}
              variant="text"
              width="20%"
              height="1.25rem"
            />
          ))}
        </div>
        {/* Data rows */}
        {Array.from({ length: 5 }).map((_, rowIndex) => (
          <div key={`row-${rowIndex}`} className="flex gap-4">
            {Array.from({ length: 4 }).map((_, colIndex) => (
              <Skeleton
                key={`cell-${rowIndex}-${colIndex}`}
                variant="text"
                width="20%"
                height="1rem"
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'avatar') {
    return (
      <div
        className={cn(
          'animate-pulse rounded-full bg-gray-200 dark:bg-gray-700',
          className
        )}
        style={{ width: width || '40px', height: height || '40px' }}
        {...props}
      />
    );
  }

  return (
    <div
      className={cn('animate-pulse rounded bg-gray-200 dark:bg-gray-700', className)}
      style={{ width, height }}
      {...props}
    />
  );
}
