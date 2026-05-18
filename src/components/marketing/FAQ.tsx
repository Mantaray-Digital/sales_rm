'use client';

import { Accordion } from '@/components/ui/Accordion';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { cn } from '@/lib/utils';

const faqItems = [
  {
    id: '1',
    title: 'What is SalesRM?',
    content:
      'SalesRM is an affordable CRM designed for small to mid-size sales teams. It combines visual pipeline management with robust client health tracking, helping sales reps close deals and maintain strong customer relationships—all without the complexity and cost of enterprise solutions.',
  },
  {
    id: '2',
    title: 'How is SalesRM different from other CRMs?',
    content:
      'Unlike enterprise CRMs that require consultants to set up and months to learn, SalesRM focuses on what sales teams actually need. We provide a clean, intuitive interface with powerful features like visual pipelines, smart automation, and actionable insights—at a fraction of the cost.',
  },
  {
    id: '3',
    title: 'Can I import my existing data?',
    content:
      'Yes! You can import contacts and deals from CSV files, or migrate from popular CRMs like Salesforce, HubSpot, and Pipedrive. Our import wizard guides you through the process, and most teams are fully migrated within an hour.',
  },
  {
    id: '4',
    title: 'Is there a free trial?',
    content:
      'Absolutely! All paid plans include a 14-day free trial with full access to all features. No credit card required to start. You can also use our Starter plan completely free forever with limited features.',
  },
  {
    id: '5',
    title: 'How does pricing work?',
    content:
      'We charge per user per month with no hidden fees or long-term contracts. You can upgrade, downgrade, or cancel at any time. Volume discounts are available for larger teams on annual plans.',
  },
  {
    id: '6',
    title: 'Is my data secure?',
    content:
      'Security is our top priority. We use industry-standard encryption (AES-256) for data at rest and in transit. Our infrastructure is hosted on secure cloud providers with SOC 2 compliance. We also offer SSO and SAML for Enterprise customers.',
  },
  {
    id: '7',
    title: 'Can I cancel anytime?',
    content:
      'Yes, you can cancel your subscription at any time with no penalties. Your data remains accessible for 30 days after cancellation, and you can export everything before your account is closed.',
  },
  {
    id: '8',
    title: 'What support do you offer?',
    content:
      'All plans include email support with a response time of under 24 hours. Pro plans get priority support with live chat during business hours. Enterprise customers receive a dedicated success manager and phone support.',
  },
];

export function FAQ() {
  const { ref: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { ref: accordionRef, isVisible: accordionVisible } = useScrollAnimation({ threshold: 0.1 });

  return (
    <section id="faq" className="py-20 lg:py-28 bg-white dark:bg-zinc-950">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={headerRef}
          className={cn(
            'text-center mb-12 scroll-animate',
            headerVisible && 'is-visible animate-fade-in-up'
          )}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Frequently asked questions
          </h2>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            Everything you need to know about SalesRM. Can&apos;t find what you&apos;re looking for?{' '}
            <a
              href="#"
              className="text-orange-500 hover:text-orange-600 font-medium"
            >
              Contact our team
            </a>
            .
          </p>
        </div>

        <div
          ref={accordionRef}
          className={cn(
            'scroll-animate',
            accordionVisible && 'is-visible animate-fade-in-up animation-delay-200'
          )}
        >
          <Accordion items={faqItems} />
        </div>
      </div>
    </section>
  );
}
