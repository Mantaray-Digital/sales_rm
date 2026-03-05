'use client';

import { Zap } from 'lucide-react';
import Link from 'next/link';
import { PLAN_DISPLAY_NAMES } from '@/hooks/convex/useBilling';

interface UpgradePromptProps {
  message?: string;
  requiredPlan?: 'PRO' | 'PREMIUM';
  compact?: boolean;
}

export function UpgradePrompt({
  message,
  requiredPlan = 'PRO',
  compact = false,
}: UpgradePromptProps) {
  if (compact) {
    return (
      <Link
        href="/settings/billing"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 rounded-md text-xs font-medium hover:bg-orange-200 dark:hover:bg-orange-950/50"
      >
        <Zap className="w-3 h-3" />
        Upgrade
      </Link>
    );
  }

  return (
    <div className="border border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950/20 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 bg-orange-100 dark:bg-orange-950/30 rounded-full flex items-center justify-center flex-shrink-0">
          <Zap className="w-4 h-4 text-orange-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-orange-700 dark:text-orange-300 mb-1">
            Upgrade to {PLAN_DISPLAY_NAMES[requiredPlan]}
          </p>
          <p className="text-sm text-orange-600 dark:text-orange-400">
            {message || `This feature requires a ${PLAN_DISPLAY_NAMES[requiredPlan]} subscription.`}
          </p>
        </div>
        <Link
          href="/settings/billing"
          className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-md text-sm font-medium flex-shrink-0"
        >
          Upgrade
        </Link>
      </div>
    </div>
  );
}
