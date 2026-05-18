'use client';

import Link from 'next/link';
import {
  Check,
  Lock,
  Shield,
  TrendingUp,
  Users,
  BarChart3,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type AuthVariant = 'signin' | 'signup' | 'forgot' | 'reset';

interface AuthSidePanelProps {
  variant: AuthVariant;
}

const variantContent: Record<
  AuthVariant,
  {
    headline: string;
    subheadline: string;
  }
> = {
  signin: {
    headline: 'Welcome back',
    subheadline: 'Sign in to access your pipeline and close more deals.',
  },
  signup: {
    headline: 'Start closing more deals',
    subheadline:
      'Join thousands of sales teams using SalesRM to grow their business.',
  },
  forgot: {
    headline: 'No worries',
    subheadline: "We'll send you a link to reset your password.",
  },
  reset: {
    headline: 'Almost there',
    subheadline: 'Create a new password to secure your account.',
  },
};

const signupFeatures = [
  { icon: TrendingUp, text: 'Visual pipeline management' },
  { icon: Users, text: 'Contact & account tracking' },
  { icon: BarChart3, text: 'Real-time analytics' },
  { icon: Zap, text: 'Smart automation' },
];

export function AuthSidePanel({ variant }: AuthSidePanelProps) {
  const content = variantContent[variant];

  return (
    <div className="hidden lg:flex lg:w-[55%] gradient-auth-panel relative overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative flex flex-col justify-center px-12 lg:px-16 py-12 w-full">
        <Link href="/" className="flex items-center gap-2 mb-12">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg flex items-center justify-center shadow-lg">
            <span className="text-white font-bold">SR</span>
          </div>
          <span className="font-bold text-xl text-white">SalesRM</span>
        </Link>

        <div className="mb-12">
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4 animate-fade-in-left">
            {content.headline}
          </h1>
          <p className="text-lg text-zinc-400 max-w-md animate-fade-in-left animation-delay-100">
            {content.subheadline}
          </p>
        </div>

        {variant === 'signup' && (
          <div className="space-y-4 mb-12 animate-fade-in-left animation-delay-200">
            {signupFeatures.map((feature, index) => (
              <div
                key={feature.text}
                className="flex items-center gap-3"
                style={{ animationDelay: `${200 + index * 100}ms` }}
              >
                <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
                  <feature.icon className="w-5 h-5 text-orange-400" />
                </div>
                <span className="text-zinc-300">{feature.text}</span>
              </div>
            ))}
          </div>
        )}

        {variant === 'signin' && (
          <div className="animate-fade-in-left animation-delay-200">
            <div className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-6 max-w-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold">JD</span>
                </div>
                <div>
                  <div className="font-medium text-white">Sales Manager</div>
                  <div className="text-sm text-zinc-500">SaaS Industry</div>
                </div>
              </div>
              <p className="text-zinc-400 text-sm italic">
                &ldquo;Finally, a CRM that my team actually uses. We&apos;ve closed 30% more deals since switching to SalesRM.&rdquo;
              </p>
            </div>
          </div>
        )}

        {variant === 'forgot' && (
          <div className="animate-fade-in-left animation-delay-200">
            <div className="w-24 h-24 bg-orange-500/20 rounded-2xl flex items-center justify-center mx-0">
              <Lock className="w-12 h-12 text-orange-400 animate-pulse" />
            </div>
          </div>
        )}

        {variant === 'reset' && (
          <div className="animate-fade-in-left animation-delay-200">
            <div className="w-24 h-24 bg-green-500/20 rounded-2xl flex items-center justify-center mx-0">
              <Shield className="w-12 h-12 text-green-400" />
            </div>
          </div>
        )}

        <div className="mt-auto pt-8">
          <div className="flex items-center gap-6 text-sm text-zinc-500">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-500" />
              <span>SOC 2 Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-500" />
              <span>256-bit Encryption</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
