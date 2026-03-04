'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { cn } from '@/lib/utils';

export function CTA() {
  const { ref, isVisible } = useScrollAnimation();

  return (
    <section
      ref={ref}
      className="relative py-20 lg:py-28 overflow-hidden"
    >
      <div className="absolute inset-0 gradient-primary opacity-95" />
      
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2
          className={cn(
            'text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6 scroll-animate',
            isVisible && 'is-visible animate-fade-in-up'
          )}
        >
          Ready to transform your sales process?
        </h2>
        
        <p
          className={cn(
            'text-lg sm:text-xl text-orange-100 mb-8 max-w-2xl mx-auto scroll-animate',
            isVisible && 'is-visible animate-fade-in-up animation-delay-100'
          )}
        >
          Join thousands of sales teams closing more deals with SalesRM. Start your free trial today—no credit card required.
        </p>

        <div
          className={cn(
            'flex flex-col sm:flex-row gap-4 justify-center scroll-animate',
            isVisible && 'is-visible animate-fade-in-up animation-delay-200'
          )}
        >
          <Link href="/signup">
            <Button
              size="lg"
              variant="secondary"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="bg-white text-orange-600 hover:bg-orange-50 shadow-lg hover:shadow-xl transition-all"
            >
              Start Your Free Trial
            </Button>
          </Link>
          <Link href="#pricing">
            <Button
              size="lg"
              variant="ghost"
              className="text-white hover:bg-white/10"
            >
              View Pricing
            </Button>
          </Link>
        </div>

        <p
          className={cn(
            'mt-8 text-sm text-orange-200 scroll-animate',
            isVisible && 'is-visible animate-fade-in-up animation-delay-300'
          )}
        >
          Trusted by 2,500+ sales teams worldwide
        </p>
      </div>
    </section>
  );
}
