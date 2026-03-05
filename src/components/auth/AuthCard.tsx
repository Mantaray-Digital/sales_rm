'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

interface AuthCardProps {
  children: React.ReactNode;
  className?: string;
}

export function AuthCard({ children, className }: AuthCardProps) {
  return (
    <div
      className={cn(
        'w-full max-w-md animate-fade-in-right',
        className
      )}
    >
      <div className="lg:hidden mb-8">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg flex items-center justify-center shadow-md">
            <span className="text-white font-bold text-sm">SR</span>
          </div>
          <span className="font-bold text-xl text-zinc-900 dark:text-zinc-100">
            SalesRM
          </span>
        </Link>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-zinc-200 dark:border-zinc-800 p-8">
        {children}
      </div>
    </div>
  );
}
