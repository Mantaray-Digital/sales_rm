'use client';

import { Upload, Kanban, TrendingUp } from 'lucide-react';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { cn } from '@/lib/utils';

const steps = [
  {
    number: '01',
    icon: Upload,
    title: 'Import Your Data',
    description:
      'Upload contacts from CSV or connect your email. Get started in minutes, not days. We handle the heavy lifting.',
  },
  {
    number: '02',
    icon: Kanban,
    title: 'Build Your Pipeline',
    description:
      'Create deal stages that match your sales process. Drag deals as they progress. Full visibility at every step.',
  },
  {
    number: '03',
    icon: TrendingUp,
    title: 'Close & Grow',
    description:
      'Track wins, analyze performance, and scale what works. Turn data into insights and insights into revenue.',
  },
];

export function HowItWorks() {
  const { ref: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { ref: stepsRef, isVisible: stepsVisible } = useScrollAnimation({ threshold: 0.1 });

  return (
    <section
      id="how-it-works"
      className="py-20 lg:py-28 bg-zinc-50 dark:bg-zinc-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={headerRef}
          className={cn(
            'text-center max-w-3xl mx-auto mb-16 scroll-animate',
            headerVisible && 'is-visible animate-fade-in-up'
          )}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Up and running in 3 simple steps
          </h2>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            No lengthy onboarding. No complicated setup. Start selling faster with a CRM that gets out of your way.
          </p>
        </div>

        <div ref={stepsRef} className="relative">
          <div className="hidden lg:block absolute top-10 left-[16.67%] right-[16.67%] h-0.5">
            <div
              className={cn(
                'h-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500',
                stepsVisible && 'animate-draw-line'
              )}
              style={{
                transform: stepsVisible ? 'scaleX(1)' : 'scaleX(0)',
                transformOrigin: 'left',
                transition: 'transform 1s ease-out 0.5s',
              }}
            />
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className={cn(
                  'relative text-center scroll-animate',
                  stepsVisible && 'is-visible animate-fade-in-up'
                )}
                style={{
                  animationDelay: stepsVisible ? `${index * 200}ms` : '0ms',
                }}
              >
                <div className="relative inline-flex mb-6">
                  <div
                    className={cn(
                      'w-20 h-20 bg-white dark:bg-zinc-800 rounded-2xl shadow-lg flex items-center justify-center border-2 border-orange-500 scroll-animate',
                      stepsVisible && 'is-visible animate-bounce-in'
                    )}
                    style={{
                      animationDelay: stepsVisible ? `${index * 200 + 100}ms` : '0ms',
                    }}
                  >
                    <step.icon className="w-8 h-8 text-orange-500" />
                  </div>
                  <span className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-md">
                    {step.number.slice(-1)}
                  </span>
                </div>

                <h3 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  {step.title}
                </h3>
                <p className="text-zinc-600 dark:text-zinc-400 max-w-xs mx-auto">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
