'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CreditCard,
  Users,
  Crown,
  Zap,
  Check,
  X,
  AlertTriangle,
  Clock,
  ExternalLink,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/convex/useAuth';
import {
  useBillingOverview,
  useTrialInfo,
  usePlanLimits,
  useCreateCheckout,
  useCreatePortal,
  useCancelSubscription,
  isTrialExpiringSoon,
  isApproachingLimit,
  getUsagePercentage,
  formatLimit,
  PLAN_DISPLAY_NAMES,
  PLAN_DESCRIPTIONS,
  PLAN_PRICING,
} from '@/hooks/convex/useBilling';
import { UpgradeModal } from './UpgradeModal';

interface BillingSettingsClientProps {
  canEdit: boolean;
}

const PLAN_BADGES: Record<string, { bg: string; text: string }> = {
  STARTER: { bg: 'bg-zinc-100 dark:bg-zinc-800', text: 'text-zinc-600 dark:text-zinc-400' },
  PRO: { bg: 'bg-blue-100 dark:bg-blue-950/30', text: 'text-blue-600 dark:text-blue-400' },
  PREMIUM: { bg: 'bg-purple-100 dark:bg-purple-950/30', text: 'text-purple-600 dark:text-purple-400' },
};

const STATUS_BADGES: Record<string, { bg: string; text: string; label: string }> = {
  ACTIVE: { bg: 'bg-green-100 dark:bg-green-950/30', text: 'text-green-600 dark:text-green-400', label: 'Active' },
  TRIALING: { bg: 'bg-yellow-100 dark:bg-yellow-950/30', text: 'text-yellow-600 dark:text-yellow-400', label: 'Trial' },
  CANCELED: { bg: 'bg-red-100 dark:bg-red-950/30', text: 'text-red-600 dark:text-red-400', label: 'Canceled' },
  PAST_DUE: { bg: 'bg-orange-100 dark:bg-orange-950/30', text: 'text-orange-600 dark:text-orange-400', label: 'Past Due' },
};

const PLAN_FEATURES: Record<string, { name: string; starter: boolean; pro: boolean; premium: boolean }[]> = {
  limits: [
    { name: 'Contacts', starter: true, pro: true, premium: true },
    { name: 'Deals', starter: true, pro: true, premium: true },
    { name: 'Pipelines', starter: true, pro: true, premium: true },
    { name: 'Team Members', starter: true, pro: true, premium: true },
  ],
  features: [
    { name: 'Email Integration', starter: false, pro: true, premium: true },
    { name: 'Advanced Analytics', starter: false, pro: true, premium: true },
    { name: 'Custom Fields', starter: false, pro: true, premium: true },
    { name: 'API Access', starter: false, pro: false, premium: true },
    { name: 'Priority Support', starter: false, pro: false, premium: true },
    { name: 'Custom Integrations', starter: false, pro: false, premium: true },
  ],
};

function UsageBar({ 
  label, 
  used, 
  limit, 
  icon: Icon 
}: { 
  label: string; 
  used: number; 
  limit: number; 
  icon: React.ComponentType<{ className?: string }>;
}) {
  const percentage = getUsagePercentage(used, limit);
  const approaching = isApproachingLimit(used, limit);
  const isUnlimited = limit === -1;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          <Icon className="w-4 h-4" />
          {label}
        </div>
        <span className="text-sm text-zinc-600 dark:text-zinc-400">
          {used.toLocaleString()} / {formatLimit(limit)}
        </span>
      </div>
      <div className="h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            approaching
              ? 'bg-orange-500'
              : isUnlimited
              ? 'bg-zinc-300 dark:bg-zinc-600'
              : 'bg-green-500'
          }`}
          style={{ width: isUnlimited ? '0%' : `${percentage}%` }}
        />
      </div>
      {approaching && !isUnlimited && (
        <p className="text-xs text-orange-600 dark:text-orange-400 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          Approaching limit
        </p>
      )}
    </div>
  );
}

export function BillingSettingsClient({ canEdit }: BillingSettingsClientProps) {
  const searchParams = useSearchParams();
  const currentUser = useCurrentUser();
  const organizationId = currentUser?.organizationId;

  const billingOverview = useBillingOverview(organizationId);
  const trialInfo = useTrialInfo(organizationId);
  const planLimits = usePlanLimits();

  const { checkout, isLoading: checkoutLoading, error: checkoutError } = useCreateCheckout();
  const { openPortal, isLoading: portalLoading } = useCreatePortal();
  const { cancel, isLoading: cancelLoading } = useCancelSubscription();

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'PRO' | 'PREMIUM' | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      setSuccessMessage('Your subscription has been updated successfully!');
      setTimeout(() => setSuccessMessage(null), 5000);
    } else if (searchParams.get('canceled') === 'true') {
      setErrorMessage('Checkout was canceled. No changes were made.');
      setTimeout(() => setErrorMessage(null), 5000);
    }
  }, [searchParams]);

  const isLoading = billingOverview === undefined || currentUser === undefined;
  const subscription = billingOverview?.subscription;
  const usage = billingOverview?.usage;

  const currentPlan = subscription?.plan ?? 'STARTER';
  const subscriptionStatus = subscription?.status ?? 'ACTIVE';
  const isTrialing = subscriptionStatus === 'TRIALING';
  const trialExpiringSoon = isTrialExpiringSoon(trialInfo);

  const planBadge = PLAN_BADGES[currentPlan] || PLAN_BADGES.STARTER;
  const statusBadge = STATUS_BADGES[subscriptionStatus] || STATUS_BADGES.ACTIVE;

  const handleUpgrade = (plan: 'PRO' | 'PREMIUM') => {
    setSelectedPlan(plan);
    setShowUpgradeModal(true);
  };

  const handleCheckout = async (seats: number) => {
    if (!organizationId || !selectedPlan) return;

    const productId = selectedPlan === 'PRO' 
      ? 'prod_lIrIYSINH5z6S2NpxADA8' 
      : 'prod_65Jp63zurRidjwxi1cwQdx';

    try {
      const result = await checkout({
        organizationId,
        productId,
        seats,
        successUrl: `${window.location.origin}/settings/billing?success=true`,
        cancelUrl: `${window.location.origin}/settings/billing?canceled=true`,
        customerEmail: currentUser?.email,
        customerName: currentUser?.name,
      });

      if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
      }
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to start checkout');
    }
  };

  const handleManageSubscription = async () => {
    if (!subscription?.creemCustomerId) return;

    try {
      const result = await openPortal({
        customerId: subscription.creemCustomerId,
        returnUrl: `${window.location.origin}/settings/billing`,
      });

      if (result.portalUrl) {
        window.location.href = result.portalUrl;
      }
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to open billing portal');
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscription?.creemSubscriptionId) return;

    try {
      await cancel(subscription.creemSubscriptionId);
      setShowCancelConfirm(false);
      setSuccessMessage('Your subscription has been canceled. It will remain active until the end of the billing period.');
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to cancel subscription');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="flex items-center gap-3 text-zinc-600 dark:text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading billing information...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pl-16 lg:pl-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
                <CreditCard className="w-6 h-6 text-orange-500 flex-shrink-0" />
                <span className="truncate">Billing & Subscription</span>
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Manage your subscription, view usage, and update billing details
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-6 space-y-6">
        {successMessage && (
          <div className="p-4 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 rounded-xl flex items-center gap-3">
            <Check className="w-5 h-5 flex-shrink-0" />
            {successMessage}
          </div>
        )}

        {(errorMessage || checkoutError) && (
          <div className="p-4 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl flex items-center gap-3">
            <X className="w-5 h-5 flex-shrink-0" />
            {errorMessage || checkoutError}
          </div>
        )}

        {isTrialing && trialInfo && (
          <div className={`p-4 rounded-xl flex items-center justify-between ${
            trialExpiringSoon 
              ? 'bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900' 
              : 'bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900'
          }`}>
            <div className="flex items-center gap-3">
              <Clock className={`w-5 h-5 ${trialExpiringSoon ? 'text-orange-500' : 'text-blue-500'}`} />
              <div>
                <p className={`font-medium ${trialExpiringSoon ? 'text-orange-700 dark:text-orange-300' : 'text-blue-700 dark:text-blue-300'}`}>
                  {trialExpiringSoon ? 'Trial Expiring Soon' : 'Trial Active'}
                </p>
                <p className={`text-sm ${trialExpiringSoon ? 'text-orange-600 dark:text-orange-400' : 'text-blue-600 dark:text-blue-400'}`}>
                  {trialInfo.daysRemaining} day{trialInfo.daysRemaining !== 1 ? 's' : ''} remaining in your trial
                </p>
              </div>
            </div>
            <button
              onClick={() => handleUpgrade('PRO')}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium"
            >
              Upgrade Now
            </button>
          </div>
        )}

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <Crown className="w-5 h-5 text-orange-500" />
            Current Plan
          </h2>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${planBadge.bg} ${planBadge.text}`}>
                {PLAN_DISPLAY_NAMES[currentPlan] || currentPlan}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge.bg} ${statusBadge.text}`}>
                {statusBadge.label}
              </span>
              {subscription?.seatsIncluded && (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{subscription.seatsUsed}</span> of <span className="font-medium text-zinc-900 dark:text-zinc-100">{subscription.seatsIncluded}</span> seat{subscription.seatsIncluded !== 1 ? 's' : ''}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              {subscription?.creemCustomerId && canEdit && (
                <button
                  onClick={handleManageSubscription}
                  disabled={portalLoading}
                  className="px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg flex items-center gap-2"
                >
                  {portalLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ExternalLink className="w-4 h-4" />
                  )}
                  Manage Subscription
                </button>
              )}
            </div>
          </div>
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
            {PLAN_DESCRIPTIONS[currentPlan] || 'Manage your CRM with our flexible plans'}
          </p>
          {subscription?.currentPeriodEnd && (
            <p className="mt-2 text-xs text-zinc-500">
              {subscriptionStatus === 'CANCELED' ? 'Access until' : 'Next billing date'}:{' '}
              {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
            </p>
          )}
        </div>

        {usage && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-orange-500" />
              Usage Overview
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <UsageBar
                label="Seats"
                used={usage.seats.used}
                limit={usage.seats.limit}
                icon={Users}
              />
              <UsageBar
                label="Contacts"
                used={usage.contacts.used}
                limit={usage.contacts.limit}
                icon={Users}
              />
              <UsageBar
                label="Deals"
                used={usage.deals.used}
                limit={usage.deals.limit}
                icon={CreditCard}
              />
              <UsageBar
                label="Pipelines"
                used={usage.pipelines.used}
                limit={usage.pipelines.limit}
                icon={Zap}
              />
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-6">
            Compare Plans
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['STARTER', 'PRO', 'PREMIUM'] as const).map((plan) => {
              const isCurrentPlan = currentPlan === plan;
              const pricing = PLAN_PRICING[plan];
              const badge = PLAN_BADGES[plan];

              return (
                <div
                  key={plan}
                  className={`p-5 rounded-xl border-2 transition-all ${
                    isCurrentPlan
                      ? 'border-orange-500 bg-orange-50/50 dark:bg-orange-950/10'
                      : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
                      {PLAN_DISPLAY_NAMES[plan]}
                    </span>
                    {isCurrentPlan && (
                      <span className="text-xs font-medium text-orange-600 dark:text-orange-400">Current</span>
                    )}
                  </div>
                  <div className="mb-3">
                    {pricing.price > 0 ? (
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">${pricing.price}</span>
                        <span className="text-sm text-zinc-500">/{pricing.unit}</span>
                      </div>
                    ) : (
                      <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                        {plan === 'STARTER' ? 'Free' : 'Contact Sales'}
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
                    {PLAN_DESCRIPTIONS[plan]}
                  </p>
                  <div className="space-y-2 mb-4">
                    {PLAN_FEATURES.features.slice(0, 4).map((feature) => {
                      const hasFeature = plan === 'STARTER' 
                        ? feature.starter 
                        : plan === 'PRO' 
                        ? feature.pro 
                        : feature.premium;
                      return (
                        <div key={feature.name} className="flex items-center gap-2 text-sm">
                          {hasFeature ? (
                            <Check className="w-4 h-4 text-green-500" />
                          ) : (
                            <X className="w-4 h-4 text-zinc-300 dark:text-zinc-600" />
                          )}
                          <span className={hasFeature ? 'text-zinc-700 dark:text-zinc-300' : 'text-zinc-400 dark:text-zinc-600'}>
                            {feature.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {canEdit && !isCurrentPlan && plan !== 'STARTER' && (
                    <button
                      onClick={() => handleUpgrade(plan as 'PRO' | 'PREMIUM')}
                      className="w-full px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                    >
                      Upgrade to {PLAN_DISPLAY_NAMES[plan]}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                  {isCurrentPlan && (
                    <div className="w-full px-4 py-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 rounded-lg text-sm font-medium text-center">
                      Current Plan
                    </div>
                  )}
                  {canEdit && !isCurrentPlan && plan === 'STARTER' && currentPlan !== 'STARTER' && (
                    <button
                      onClick={() => setShowCancelConfirm(true)}
                      className="w-full px-4 py-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-sm font-medium"
                    >
                      Downgrade to Free
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {subscription && currentPlan !== 'STARTER' && canEdit && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              Cancel Subscription
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
              If you cancel, your subscription will remain active until the end of your current billing period.
              You can resubscribe at any time.
            </p>
            <button
              onClick={() => setShowCancelConfirm(true)}
              className="px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg text-sm font-medium"
            >
              Cancel Subscription
            </button>
          </div>
        )}

        {!subscription && canEdit && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 text-center">
            <CreditCard className="w-12 h-12 text-zinc-300 dark:text-zinc-600 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              No Active Subscription
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
              You are currently on the free plan. Upgrade to unlock more features and higher limits.
            </p>
            <button
              onClick={() => handleUpgrade('PRO')}
              className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium"
            >
              Set Up Billing
            </button>
          </div>
        )}

        {!canEdit && (
          <div className="text-center text-sm text-zinc-500 py-4">
            You don&apos;t have permission to modify billing settings.
          </div>
        )}
      </div>

      {showUpgradeModal && selectedPlan && (
        <UpgradeModal
          plan={selectedPlan}
          currentSeats={subscription?.seatsIncluded ?? 1}
          pricePerSeat={PLAN_PRICING[selectedPlan]?.price ?? 0}
          isLoading={checkoutLoading}
          onClose={() => {
            setShowUpgradeModal(false);
            setSelectedPlan(null);
          }}
          onConfirm={handleCheckout}
        />
      )}

      {showCancelConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl w-full max-w-md">
            <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">Cancel Subscription</h3>
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/20 rounded-lg mb-4">
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-700 dark:text-red-300">Are you sure?</p>
                  <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                    Your subscription will remain active until the end of your billing period. 
                    After that, you will lose access to premium features.
                  </p>
                </div>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
                If you have any feedback or concerns, please reach out to our support team before canceling.
              </p>
            </div>
            <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
              >
                Keep Subscription
              </button>
              <button
                onClick={handleCancelSubscription}
                disabled={cancelLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 flex items-center gap-2"
              >
                {cancelLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Cancel Subscription
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
