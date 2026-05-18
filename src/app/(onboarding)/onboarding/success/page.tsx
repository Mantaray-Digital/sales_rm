'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, Loader2 } from 'lucide-react';
import { useMutation } from 'convex/react';
import { makeFunctionReference } from 'convex/server';

// `api.auth.*` resolution through Convex's FilterApi triggers TS2589 against
// our 60-table schema. Use a direct function reference, mirroring the
// workaround in useAuth.ts.
const completeOnboardingRef = makeFunctionReference<
  'mutation',
  { plan: 'STARTER' | 'PRO' } & Record<string, unknown>,
  unknown
>('auth/mutations:completeOnboarding');

export default function OnboardingSuccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const completeOnboarding = useMutation(completeOnboardingRef);
  
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const creemSessionId = searchParams.get('session_id');
    
    if (!creemSessionId) {
      setStatus('error');
      setError('Missing payment session information');
      return;
    }

    const finishOnboarding = async () => {
      try {
        await completeOnboarding({
          plan: 'PRO',
        });
        
        setStatus('success');
        
        setTimeout(() => {
          router.push('/dashboard');
        }, 2000);
      } catch (err) {
        console.error('Failed to complete onboarding:', err);
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Failed to complete setup');
      }
    };

    finishOnboarding();
  }, [searchParams, completeOnboarding, router]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-zinc-900 flex items-center justify-center">
      <div className="max-w-md mx-auto px-6 text-center">
        {status === 'processing' && (
          <>
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-950/30 mb-6">
              <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
            </div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-3">
              Setting up your account...
            </h1>
            <p className="text-zinc-600 dark:text-zinc-400">
              Please wait while we finalize your subscription.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-950/30 mb-6">
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-3">
              You&apos;re all set!
            </h1>
            <p className="text-zinc-600 dark:text-zinc-400 mb-6">
              Your 7-day Pro trial is now active. Redirecting to your dashboard...
            </p>
            <div className="w-full h-1 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 animate-pulse" style={{ width: '100%' }} />
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/30 mb-6">
              <span className="text-3xl">⚠️</span>
            </div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-3">
              Something went wrong
            </h1>
            <p className="text-zinc-600 dark:text-zinc-400 mb-6">
              {error || 'We could not complete your setup. Please try again.'}
            </p>
            <button
              onClick={() => router.push('/onboarding')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-medium transition-colors"
            >
              Try Again
            </button>
          </>
        )}
      </div>
    </div>
  );
}
