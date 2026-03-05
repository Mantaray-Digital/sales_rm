'use client';

import Link from 'next/link';
import { Check, ArrowRight, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { cn } from '@/lib/utils';

const trustBadges = [
  'No credit card required',
  '14-day free trial',
  'Cancel anytime',
];

export function Hero() {
  const { ref, isVisible } = useScrollAnimation({ threshold: 0.1 });

  const scrollToSection = (sectionId: string) => {
    const element = document.querySelector(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={ref}
      className="relative min-h-screen flex items-center pt-20 pb-16 overflow-hidden"
    >
      <div className="absolute inset-0 gradient-hero-light dark:gradient-hero-dark" />
      
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-orange-200/30 dark:bg-orange-900/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-amber-200/30 dark:bg-amber-900/20 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div
            className={cn(
              'scroll-animate',
              isVisible && 'is-visible animate-fade-in-left'
            )}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-100 dark:bg-orange-950/30 rounded-full mb-6">
              <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-orange-700 dark:text-orange-400">
                Now with AI-powered insights
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-zinc-900 dark:text-zinc-100 leading-tight mb-6">
              Close More Deals,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500">
                Waste Less Time
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-zinc-600 dark:text-zinc-400 mb-8 max-w-xl">
              The CRM built for small sales teams who want enterprise features without the enterprise price tag. Visual pipeline, smart automation, actionable insights.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <Link href="/signup">
                <Button size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Start Free Trial
                </Button>
              </Link>
              <Button
                variant="outline"
                size="lg"
                leftIcon={<Play className="w-4 h-4" />}
                onClick={() => scrollToSection('#how-it-works')}
              >
                See How It Works
              </Button>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {trustBadges.map((badge) => (
                <div key={badge} className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <Check className="w-4 h-4 text-green-500" />
                  {badge}
                </div>
              ))}
            </div>
          </div>

          <div
            className={cn(
              'relative scroll-animate',
              isVisible && 'is-visible animate-fade-in-right animation-delay-200'
            )}
          >
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-orange-500/20 to-amber-500/20 rounded-2xl blur-2xl" />
              
              <div className="relative bg-zinc-800 rounded-xl overflow-hidden shadow-2xl">
                <div className="flex items-center gap-2 px-4 py-3 bg-zinc-900 border-b border-zinc-700">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500" />
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                  </div>
                  <div className="flex-1 text-center">
                    <span className="text-xs text-zinc-500">app.salesrm.com</span>
                  </div>
                </div>

                <div className="p-4 animate-float">
                  <div className="bg-zinc-900 rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-zinc-300">Pipeline Overview</span>
                      <span className="text-xs text-zinc-500">This Month</span>
                    </div>
                    <div className="grid grid-cols-4 gap-3">
                      {[
                        { label: 'Lead', value: '24', color: 'bg-orange-500' },
                        { label: 'Qualified', value: '18', color: 'bg-amber-500' },
                        { label: 'Proposal', value: '12', color: 'bg-yellow-500' },
                        { label: 'Closing', value: '8', color: 'bg-green-500' },
                      ].map((stage) => (
                        <div key={stage.label} className="text-center">
                          <div className={`w-full h-1.5 ${stage.color} rounded mb-2`} />
                          <div className="text-lg font-bold text-white">{stage.value}</div>
                          <div className="text-xs text-zinc-500">{stage.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg p-4">
                      <div className="text-2xl font-bold text-white">$847K</div>
                      <div className="text-sm text-orange-100">Pipeline Value</div>
                    </div>
                    <div className="bg-zinc-900 rounded-lg p-4">
                      <div className="text-2xl font-bold text-white">67%</div>
                      <div className="text-sm text-zinc-400">Win Rate</div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {[
                      { name: 'Acme Corp', value: '$125K', stage: 'Proposal' },
                      { name: 'TechStart Inc', value: '$89K', stage: 'Qualified' },
                      { name: 'GlobalFin', value: '$156K', stage: 'Closing' },
                    ].map((deal) => (
                      <div key={deal.name} className="flex items-center justify-between bg-zinc-900/50 rounded-lg px-3 py-2">
                        <div>
                          <div className="text-sm font-medium text-zinc-200">{deal.name}</div>
                          <div className="text-xs text-zinc-500">{deal.stage}</div>
                        </div>
                        <div className="text-sm font-semibold text-orange-400">{deal.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-4 -right-4 bg-white dark:bg-zinc-800 rounded-xl shadow-xl p-4 animate-bounce-in animation-delay-500">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Deal Won!</div>
                    <div className="text-xs text-zinc-500">Acme Corp - $125,000</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
