'use client';

import { X, Clock, Zap } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useCurrentUser } from '@/hooks/convex/useAuth';
import { useTrialInfo, isTrialExpiringSoon } from '@/hooks/convex/useBilling';

const BANNER_DISMISSED_KEY = 'salesrm_trial_banner_dismissed';

export function TrialBanner() {
  const currentUser = useCurrentUser();
  
  // Only query if we have an organizationId - prevents errors for users without orgs
  const organizationId = currentUser?.organizationId;
  const trialInfo = useTrialInfo(organizationId);
  const [isDismissed, setIsDismissed] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const dismissed = localStorage.getItem(BANNER_DISMISSED_KEY);
      const dismissedDate = dismissed ? new Date(dismissed) : null;
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      setIsDismissed(dismissedDate ? dismissedDate > oneDayAgo : false);
    }
  }, []);

  // Don't render if no org, no trial info, or dismissed
  if (!organizationId || !trialInfo || isDismissed) {
    return null;
  }

  const expiringSoon = isTrialExpiringSoon(trialInfo);
  const daysText = trialInfo.daysRemaining === 1 ? 'day' : 'days';

  const handleDismiss = () => {
    localStorage.setItem(BANNER_DISMISSED_KEY, new Date().toISOString());
    setIsDismissed(true);
  };

  return (
    <div
      className={`px-4 py-2.5 flex items-center justify-between text-sm ${
        expiringSoon
          ? 'bg-orange-500 text-white'
          : 'bg-blue-500 text-white'
      }`}
    >
      <div className="flex items-center gap-3">
        <Clock className="w-4 h-4" />
        <span>
          <strong>{trialInfo.daysRemaining}</strong> {daysText} left in your trial
          {expiringSoon && ' - Upgrade now to keep your data'}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href="/settings/billing"
          className={`px-3 py-1 rounded-md text-sm font-medium flex items-center gap-1.5 ${
            expiringSoon
              ? 'bg-white text-orange-600 hover:bg-orange-50'
              : 'bg-white/20 hover:bg-white/30'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          Upgrade
        </Link>
        <button
          onClick={handleDismiss}
          className="p-1 hover:bg-white/20 rounded"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
