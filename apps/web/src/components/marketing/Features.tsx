'use client';

import {
  Kanban,
  Users,
  Activity,
  BarChart3,
  Bell,
  Shield,
} from 'lucide-react';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { cn } from '@/lib/utils';

const features = [
  {
    icon: Kanban,
    title: 'Visual Pipeline',
    description:
      'Drag-and-drop deals through stages. See your entire pipeline at a glance and never lose track of opportunities.',
  },
  {
    icon: Users,
    title: 'Contact Management',
    description:
      'Organize contacts and accounts with tags, notes, and relationship tracking. Build lasting customer relationships.',
  },
  {
    icon: Activity,
    title: 'Activity Tracking',
    description:
      'Log calls, emails, and meetings automatically. Never miss a follow-up with smart reminders.',
  },
  {
    icon: BarChart3,
    title: 'Sales Analytics',
    description:
      'Real-time dashboards, forecasting, and performance insights. Make data-driven decisions that close deals.',
  },
  {
    icon: Bell,
    title: 'Smart Reminders',
    description:
      'Automated task reminders and at-risk deal alerts. Stay on top of your pipeline without the mental overhead.',
  },
  {
    icon: Shield,
    title: 'Team Permissions',
    description:
      'Role-based access control for admins, managers, and reps. Keep sensitive data secure while enabling collaboration.',
  },
];

export function Features() {
  const { ref: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { ref: gridRef, isVisible: gridVisible } = useScrollAnimation({ threshold: 0.05 });

  return (
    <section id="features" className="py-20 lg:py-28 bg-white dark:bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={headerRef}
          className={cn(
            'text-center max-w-3xl mx-auto mb-16 scroll-animate',
            headerVisible && 'is-visible animate-fade-in-up'
          )}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Everything you need to close deals faster
          </h2>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            Built for sales teams who want powerful features without the learning curve. Get started in minutes, not months.
          </p>
        </div>

        <div
          ref={gridRef}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
        >
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className={cn(
                'group relative bg-zinc-50 dark:bg-zinc-900 rounded-2xl p-6 lg:p-8 border border-zinc-200 dark:border-zinc-800 hover:border-orange-300 dark:hover:border-orange-700 transition-all duration-300 hover:shadow-lg scroll-animate',
                gridVisible && 'is-visible animate-fade-in-up',
                gridVisible && `animation-delay-${(index + 1) * 100}`
              )}
              style={{
                animationDelay: gridVisible ? `${index * 100}ms` : '0ms',
              }}
            >
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-950/30 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                <feature.icon className="w-6 h-6 text-orange-500" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                {feature.title}
              </h3>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
