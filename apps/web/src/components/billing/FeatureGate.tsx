'use client';

import { ReactNode } from 'react';
import { Lock, Zap } from 'lucide-react';
import Link from 'next/link';
import { useCurrentUser } from '@/hooks/convex/useAuth';
import { useHasFeature, PLAN_DISPLAY_NAMES } from '@/hooks/convex/useBilling';

interface FeatureGateProps {
  feature: string;
  children: ReactNode;
  fallback?: ReactNode;
  showUpgradePrompt?: boolean;
  requiredPlan?: 'PRO' | 'PREMIUM';
}

export function FeatureGate({
  feature,
  children,
  fallback,
  showUpgradePrompt = true,
  requiredPlan = 'PRO',
}: FeatureGateProps) {
  const currentUser = useCurrentUser();
  const hasFeature = useHasFeature(currentUser?.organizationId, feature);

  if (hasFeature === undefined) {
    return null;
  }

  if (hasFeature) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showUpgradePrompt) {
    return null;
  }

  return (
    <div className="relative">
      <div className="opacity-50 pointer-events-none select-none blur-[1px]">
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-zinc-50/80 dark:bg-zinc-950/80 rounded-xl">
        <div className="text-center p-6 max-w-sm">
          <div className="w-12 h-12 bg-orange-100 dark:bg-orange-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6 text-orange-500" />
          </div>
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
            Upgrade to {PLAN_DISPLAY_NAMES[requiredPlan]}
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
            This feature requires a {PLAN_DISPLAY_NAMES[requiredPlan]} subscription.
          </p>
          <Link
            href="/settings/billing"
            className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium"
          >
            <Zap className="w-4 h-4" />
            Upgrade Now
          </Link>
        </div>
      </div>
    </div>
  );
}

interface FeatureButtonProps {
  feature: string;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  requiredPlan?: 'PRO' | 'PREMIUM';
}

export function FeatureButton({
  feature,
  children,
  onClick,
  className = '',
  requiredPlan = 'PRO',
}: FeatureButtonProps) {
  const currentUser = useCurrentUser();
  const hasFeature = useHasFeature(currentUser?.organizationId, feature);

  if (hasFeature === undefined) {
    return (
      <button disabled className={`opacity-50 cursor-not-allowed ${className}`}>
        {children}
      </button>
    );
  }

  if (hasFeature) {
    return (
      <button onClick={onClick} className={className}>
        {children}
      </button>
    );
  }

  return (
    <Link
      href="/settings/billing"
      className={`${className} relative group`}
      title={`Requires ${PLAN_DISPLAY_NAMES[requiredPlan]} plan`}
    >
      <span className="opacity-50">{children}</span>
      <Lock className="w-3 h-3 absolute -top-1 -right-1 text-orange-500" />
    </Link>
  );
}
