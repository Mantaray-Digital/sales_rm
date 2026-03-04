'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { cn } from '@/lib/utils';

const pricingTiers = [
  {
    name: 'Starter',
    price: '$0',
    period: '/month',
    description: 'For individuals getting started with sales tracking',
    features: [
      '100 contacts',
      '1 sales pipeline',
      'Basic reporting',
      'Email support',
      'Mobile app access',
    ],
    cta: 'Get Started Free',
    highlighted: false,
  },
  {
    name: 'Pro',
    price: '$29',
    period: '/user/month',
    description: 'For growing teams that need more power and collaboration',
    features: [
      'Unlimited contacts',
      'Multiple pipelines',
      'Advanced analytics',
      'Priority support',
      'Team collaboration',
      'Custom fields',
      'API access',
      'Integrations',
    ],
    cta: 'Start Free Trial',
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    description: 'For large organizations with advanced requirements',
    features: [
      'Everything in Pro',
      'SSO & SAML',
      'Custom integrations',
      'Dedicated success manager',
      'SLA guarantee',
      'Advanced security',
      'Custom training',
      'On-premise option',
    ],
    cta: 'Contact Sales',
    highlighted: false,
  },
];

export function Pricing() {
  const { ref: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { ref: cardsRef, isVisible: cardsVisible } = useScrollAnimation({ threshold: 0.1 });

  return (
    <section id="pricing" className="py-20 lg:py-28 bg-zinc-50 dark:bg-zinc-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={headerRef}
          className={cn(
            'text-center max-w-3xl mx-auto mb-16 scroll-animate',
            headerVisible && 'is-visible animate-fade-in-up'
          )}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            No hidden fees. No contracts. Start free and scale as you grow.
          </p>
        </div>

        <div
          ref={cardsRef}
          className="grid md:grid-cols-3 gap-6 lg:gap-8 items-start"
        >
          {pricingTiers.map((tier, index) => (
            <div
              key={tier.name}
              className={cn(
                'relative bg-white dark:bg-zinc-800 rounded-2xl p-6 lg:p-8 border scroll-animate',
                tier.highlighted
                  ? 'border-orange-500 shadow-xl shadow-orange-500/10 scale-105 z-10'
                  : 'border-zinc-200 dark:border-zinc-700',
                cardsVisible && 'is-visible animate-scale-in'
              )}
              style={{
                animationDelay: cardsVisible ? `${index * 100}ms` : '0ms',
              }}
            >
              {tier.highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <Badge variant="primary" size="md">
                    Most Popular
                  </Badge>
                </div>
              )}

              <div className="text-center mb-6">
                <h3 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                  {tier.name}
                </h3>
                <div className="flex items-baseline justify-center gap-1">
                  <span className="text-4xl font-bold text-zinc-900 dark:text-zinc-100">
                    {tier.price}
                  </span>
                  {tier.period && (
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {tier.period}
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
                  {tier.description}
                </p>
              </div>

              <ul className="space-y-3 mb-8">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-zinc-700 dark:text-zinc-300">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <Link href={tier.name === 'Enterprise' ? '#' : '/signup'} className="block">
                <Button
                  variant={tier.highlighted ? 'primary' : 'outline'}
                  fullWidth
                  className={tier.highlighted ? 'animate-pulse-glow' : ''}
                >
                  {tier.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>

        <div
          className={cn(
            'text-center mt-12 scroll-animate',
            cardsVisible && 'is-visible animate-fade-in-up animation-delay-400'
          )}
        >
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            All plans include a 14-day free trial. No credit card required.
          </p>
        </div>
      </div>
    </section>
  );
}
