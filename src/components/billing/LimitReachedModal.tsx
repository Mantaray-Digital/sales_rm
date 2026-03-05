'use client';

import { X, AlertTriangle, Zap } from 'lucide-react';
import Link from 'next/link';
import { PLAN_DISPLAY_NAMES } from '@/hooks/convex/useBilling';

interface LimitReachedModalProps {
  resource: string;
  currentUsage: number;
  limit: number;
  requiredPlan?: 'PRO' | 'PREMIUM';
  onClose: () => void;
}

export function LimitReachedModal({
  resource,
  currentUsage,
  limit,
  requiredPlan = 'PRO',
  onClose,
}: LimitReachedModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl w-full max-w-md">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            Limit Reached
          </h3>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-950/30 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <h4 className="font-medium text-zinc-900 dark:text-zinc-100 mb-1">
                You&apos;ve reached your {resource} limit
              </h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Your current plan allows up to {limit.toLocaleString()} {resource.toLowerCase()}.
                You&apos;re currently using {currentUsage.toLocaleString()}.
              </p>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-lg p-4 mb-6">
            <p className="text-sm text-zinc-700 dark:text-zinc-300 mb-2">
              Upgrade to <strong>{PLAN_DISPLAY_NAMES[requiredPlan]}</strong> to:
            </p>
            <ul className="text-sm text-zinc-600 dark:text-zinc-400 space-y-1.5">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full" />
                Get higher or unlimited {resource.toLowerCase()}
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full" />
                Unlock premium features
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full" />
                Priority support
              </li>
            </ul>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
          >
            Maybe Later
          </button>
          <Link
            href="/settings/billing"
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium flex items-center gap-2"
          >
            <Zap className="w-4 h-4" />
            Upgrade Now
          </Link>
        </div>
      </div>
    </div>
  );
}
