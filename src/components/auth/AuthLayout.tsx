'use client';

import { AuthSidePanel } from './AuthSidePanel';
import { AuthCard } from './AuthCard';

type AuthVariant = 'signin' | 'signup' | 'forgot' | 'reset';

interface AuthLayoutProps {
  variant: AuthVariant;
  children: React.ReactNode;
}

export function AuthLayout({ variant, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex">
      <AuthSidePanel variant={variant} />

      <div className="flex-1 flex items-center justify-center px-4 py-12 bg-zinc-50 dark:bg-zinc-950">
        <AuthCard>{children}</AuthCard>
      </div>
    </div>
  );
}
