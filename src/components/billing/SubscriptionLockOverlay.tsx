'use client';

import { ReactNode } from 'react';
import { Lock, CreditCard } from 'lucide-react';
import Link from 'next/link';
import { useCurrentUser } from '@/hooks/convex/useAuth';

interface SubscriptionLockOverlayProps {
  children: ReactNode;
}

export function SubscriptionLockOverlay({ children }: SubscriptionLockOverlayProps) {
  const currentUser = useCurrentUser();
  const organization = currentUser?.organization;

  const isLocked = organization?.isLocked ?? false;

  if (!isLocked) {
    return <>{children}</>;
  }

  return (
    <div className="relative">
      <div className="pointer-events-none select-none opacity-50">
        {children}
      </div>
      <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-950/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Account Access Restricted
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            Your subscription has expired. Your data is safe but you need to reactivate your subscription to continue using SalesRM.
          </p>
          <div className="space-y-3">
            <Link
              href="/settings/billing"
              className="w-full px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium flex items-center justify-center gap-2"
            >
              <CreditCard className="w-5 h-5" />
              Reactivate Subscription
            </Link>
            <p className="text-xs text-zinc-500">
              Your data is preserved and will be available once you reactivate
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
