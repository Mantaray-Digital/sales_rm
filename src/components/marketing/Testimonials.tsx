'use client';

import { Quote } from 'lucide-react';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { cn } from '@/lib/utils';

const testimonials = [
  {
    quote:
      "Finally, a CRM that doesn't require a PhD to set up. We were up and running in an hour, and my team actually uses it every day.",
    role: 'Sales Manager',
    industry: 'SaaS',
    initials: 'SM',
  },
  {
    quote:
      "Switched from Salesforce and cut our costs by 80%. The pipeline view is actually better, and I don't need a consultant to make changes.",
    role: 'VP Sales',
    industry: 'Consulting',
    initials: 'VP',
  },
  {
    quote:
      "My team actually uses this one. That's never happened with a CRM before. The mobile app alone has transformed how we work in the field.",
    role: 'Founder',
    industry: 'E-commerce',
    initials: 'FD',
  },
];

export function Testimonials() {
  const { ref: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { ref: cardsRef, isVisible: cardsVisible } = useScrollAnimation({ threshold: 0.1 });

  return (
    <section className="py-20 lg:py-28 bg-white dark:bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={headerRef}
          className={cn(
            'text-center max-w-3xl mx-auto mb-16 scroll-animate',
            headerVisible && 'is-visible animate-fade-in-up'
          )}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Trusted by sales teams everywhere
          </h2>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            Don&apos;t just take our word for it. Here&apos;s what sales professionals say about SalesRM.
          </p>
        </div>

        <div
          ref={cardsRef}
          className="grid md:grid-cols-3 gap-6 lg:gap-8"
        >
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className={cn(
                'relative bg-zinc-50 dark:bg-zinc-900 rounded-2xl p-6 lg:p-8 border border-zinc-200 dark:border-zinc-800 scroll-animate',
                cardsVisible && 'is-visible animate-fade-in-up'
              )}
              style={{
                animationDelay: cardsVisible ? `${index * 150}ms` : '0ms',
              }}
            >
              <Quote className="w-10 h-10 text-orange-500/20 mb-4" />
              
              <p className="text-zinc-700 dark:text-zinc-300 mb-6 leading-relaxed">
                &ldquo;{testimonial.quote}&rdquo;
              </p>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold text-sm">
                    {testimonial.initials}
                  </span>
                </div>
                <div>
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                    {testimonial.role}
                  </div>
                  <div className="text-sm text-zinc-500 dark:text-zinc-400">
                    {testimonial.industry}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
