'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Rocket,
  Check,
  Users,
  Zap,
  Crown,
  ArrowRight,
  Sparkles,
  Shield,
  Mail,
  CreditCard,
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/convex/useAuth';
import { useConvexAuth, useMutation, useAction } from 'convex/react';
import { makeFunctionReference } from 'convex/server';
import type { Id } from '@/convex/_generated/dataModel';

// `api.auth.*` and `api.billing.*` resolution through Convex's FilterApi
// triggers TS2589 against our 60-table schema. Use direct function references,
// mirroring the workaround in useAuth.ts.
const completeOnboardingRef = makeFunctionReference<
  'mutation',
  { plan: 'STARTER' | 'PRO' } & Record<string, unknown>,
  unknown
>('auth/mutations:completeOnboarding');

const createCheckoutRef = makeFunctionReference<
  'action',
  {
    organizationId: Id<'organizations'>;
    productId: string;
    seats: number;
    successUrl: string;
    cancelUrl?: string;
    customerEmail?: string;
    customerName?: string;
  } & Record<string, unknown>,
  { checkoutUrl: string; checkoutId: string }
>('billing/checkout:createCheckoutSession');

// Pro product ID from Creem (test mode)
const CREEM_PRO_PRODUCT_ID = process.env.NEXT_PUBLIC_CREEM_PRO_PRODUCT_ID || 'prod_lIrIYSINH5z6S2NpxADA8';

type PlanChoice = 'STARTER' | 'PRO';

const PLANS = [
  {
    id: 'STARTER' as const,
    name: 'Starter',
    price: 'Free',
    priceDetail: 'forever',
    description: 'For individuals getting started with sales tracking',
    icon: Zap,
    color: 'zinc',
    features: [
      { text: '1 user', included: true },
      { text: '50 contacts', included: true },
      { text: '25 deals', included: true },
      { text: '1 pipeline', included: true },
      { text: 'Basic reporting', included: true },
      { text: 'Email integration', included: false },
      { text: 'Advanced analytics', included: false },
      { text: 'API access', included: false },
    ],
    cta: 'Start Free',
    popular: false,
  },
  {
    id: 'PRO' as const,
    name: 'Pro',
    price: '$10',
    priceDetail: 'per user/month',
    description: 'For growing teams that need more power',
    icon: Crown,
    color: 'orange',
    features: [
      { text: 'Unlimited users', included: true },
      { text: 'Unlimited contacts', included: true },
      { text: 'Unlimited deals', included: true },
      { text: 'Unlimited pipelines', included: true },
      { text: 'Advanced reporting', included: true },
      { text: 'Email integration', included: true },
      { text: 'Advanced analytics', included: true },
      { text: 'API access', included: true },
    ],
    cta: 'Start 7-Day Free Trial',
    popular: true,
    trial: '7-day free trial • Cancel anytime',
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  const currentUser = useCurrentUser();
  const completeOnboarding = useMutation(completeOnboardingRef);
  const createCheckout = useAction(createCheckoutRef);
  
  const [selectedPlan, setSelectedPlan] = useState<PlanChoice>('PRO');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContinue = async () => {
    if (!isAuthenticated || !currentUser) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      if (selectedPlan === 'STARTER') {
        await completeOnboarding({
          plan: 'STARTER',
        });
        router.push('/dashboard');
      } else {
        const baseUrl = window.location.origin;
        const result = await createCheckout({
          organizationId: currentUser.organizationId,
          productId: CREEM_PRO_PRODUCT_ID,
          seats: 1,
          successUrl: `${baseUrl}/onboarding/success`,
          cancelUrl: `${baseUrl}/onboarding`,
          customerEmail: currentUser.email,
          customerName: currentUser.name,
        });
        
        if (result.checkoutUrl) {
          window.location.href = result.checkoutUrl;
        } else {
          throw new Error('No checkout URL returned');
        }
      }
    } catch (err) {
      console.error('Failed to continue:', err);
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setIsLoading(false);
    }
  };

  if (!currentUser || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-pulse text-zinc-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-zinc-900">
      <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-orange-100 dark:bg-orange-950/30 mb-6">
            <Rocket className="w-8 h-8 text-orange-500" />
          </div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-3">
            Welcome to SalesRM, {currentUser.name?.split(' ')[0]}!
          </h1>
          <p className="text-lg text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto">
            Choose the plan that works best for you. You can always upgrade or change later.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-10">
          {PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const Icon = plan.icon;
            
            return (
              <button
                key={plan.id}
                onClick={() => setSelectedPlan(plan.id)}
                className={`relative text-left p-6 rounded-2xl border-2 transition-all ${
                  isSelected
                    ? 'border-orange-500 bg-white dark:bg-zinc-900 shadow-lg shadow-orange-500/10'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-6">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-500 text-white text-xs font-medium">
                      <Sparkles className="w-3 h-3" />
                      Most Popular
                    </span>
                  </div>
                )}
                
                {isSelected && (
                  <div className="absolute top-4 right-4">
                    <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-4 mb-4">
                  <div className={`p-3 rounded-xl ${
                    plan.id === 'PRO' 
                      ? 'bg-orange-100 dark:bg-orange-950/30' 
                      : 'bg-zinc-100 dark:bg-zinc-800'
                  }`}>
                    <Icon className={`w-6 h-6 ${
                      plan.id === 'PRO' ? 'text-orange-500' : 'text-zinc-500'
                    }`} />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                      {plan.name}
                    </h3>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                        {plan.price}
                      </span>
                      <span className="text-sm text-zinc-500">
                        {plan.priceDetail}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
                  {plan.description}
                </p>

                {plan.trial && (
                  <div className="mb-4 px-3 py-2 rounded-lg bg-orange-50 dark:bg-orange-950/20 text-orange-700 dark:text-orange-400 text-sm font-medium flex items-center gap-2">
                    <CreditCard className="w-4 h-4" />
                    {plan.trial}
                  </div>
                )}

                <div className="space-y-2">
                  {plan.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm">
                      {feature.included ? (
                        <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-zinc-300 dark:border-zinc-600 flex-shrink-0" />
                      )}
                      <span className={feature.included 
                        ? 'text-zinc-700 dark:text-zinc-300' 
                        : 'text-zinc-400 dark:text-zinc-600'
                      }>
                        {feature.text}
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="text-center">
          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-sm">
              {error}
            </div>
          )}
          
          <button
            onClick={handleContinue}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-8 py-4 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-lg font-semibold transition-colors"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {selectedPlan === 'PRO' ? 'Redirecting to checkout...' : 'Setting up your account...'}
              </>
            ) : (
              <>
                {selectedPlan === 'PRO' ? 'Start Your Free Trial' : 'Get Started'}
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
          
          <p className="mt-4 text-sm text-zinc-500">
            {selectedPlan === 'PRO' 
              ? "You'll be redirected to enter your payment details. Your card won't be charged for 7 days."
              : "You can upgrade to Pro anytime from settings."
            }
          </p>
        </div>

        <div className="mt-16 pt-8 border-t border-zinc-200 dark:border-zinc-800">
          <div className="grid grid-cols-3 gap-6 text-center">
            <div>
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 mb-2">
                <Shield className="w-5 h-5 text-zinc-500" />
              </div>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Bank-level Security</p>
              <p className="text-xs text-zinc-500">256-bit SSL encryption</p>
            </div>
            <div>
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 mb-2">
                <Users className="w-5 h-5 text-zinc-500" />
              </div>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">2,500+ Teams</p>
              <p className="text-xs text-zinc-500">Trust SalesRM</p>
            </div>
            <div>
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 mb-2">
                <Mail className="w-5 h-5 text-zinc-500" />
              </div>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">24/7 Support</p>
              <p className="text-xs text-zinc-500">We&apos;re here to help</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
